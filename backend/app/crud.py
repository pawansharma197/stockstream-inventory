from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app import models, schemas

# --- CUSTOM EXCEPTIONS ---
class DuplicateSKUError(Exception):
    def __init__(self, sku: str):
        super().__init__(f"Product with SKU '{sku}' already exists.")
        self.sku = sku

class DuplicateEmailError(Exception):
    def __init__(self, email: str):
        super().__init__(f"Customer with email '{email}' already exists.")
        self.email = email

class CustomerNotFoundError(Exception):
    def __init__(self, customer_id: int):
        super().__init__(f"Customer with ID {customer_id} not found.")
        self.customer_id = customer_id

class ProductNotFoundError(Exception):
    def __init__(self, product_id: int):
        super().__init__(f"Product with ID {product_id} not found.")
        self.product_id = product_id

class InsufficientStockError(Exception):
    def __init__(self, product_name: str, sku: str, requested: int, available: int):
        super().__init__(
            f"Insufficient stock for '{product_name}' (SKU: {sku}). "
            f"Requested: {requested}, Available: {available}."
        )
        self.product_name = product_name
        self.sku = sku
        self.requested = requested
        self.available = available


# --- PRODUCT CRUD ---
def get_product(db: Session, product_id: int):
    return db.query(models.Product).filter(models.Product.id == product_id).first()

def get_product_by_sku(db: Session, sku: str):
    return db.query(models.Product).filter(models.Product.sku == sku).first()

def get_products(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Product).offset(skip).limit(limit).all()

def create_product(db: Session, product: schemas.ProductCreate):
    # Check uniqueness of SKU
    existing = get_product_by_sku(db, product.sku)
    if existing:
        raise DuplicateSKUError(product.sku)
    
    db_product = models.Product(
        sku=product.sku,
        name=product.name,
        description=product.description,
        price=product.price,
        stock_quantity=product.stock_quantity
    )
    db.add(db_product)
    try:
        db.commit()
        db.refresh(db_product)
        return db_product
    except IntegrityError:
        db.rollback()
        raise DuplicateSKUError(product.sku)

def update_product(db: Session, product_id: int, product_update: schemas.ProductUpdate):
    db_product = get_product(db, product_id)
    if not db_product:
        raise ProductNotFoundError(product_id)
    
    update_data = product_update.model_dump(exclude_unset=True)
    
    if "sku" in update_data and update_data["sku"] != db_product.sku:
        existing = get_product_by_sku(db, update_data["sku"])
        if existing:
            raise DuplicateSKUError(update_data["sku"])

    for key, value in update_data.items():
        setattr(db_product, key, value)
    
    try:
        db.commit()
        db.refresh(db_product)
        return db_product
    except IntegrityError:
        db.rollback()
        raise DuplicateSKUError(update_data.get("sku", ""))

def delete_product(db: Session, product_id: int):
    db_product = get_product(db, product_id)
    if not db_product:
        raise ProductNotFoundError(product_id)
    db.delete(db_product)
    db.commit()
    return db_product


# --- CUSTOMER CRUD ---
def get_customer(db: Session, customer_id: int):
    return db.query(models.Customer).filter(models.Customer.id == customer_id).first()

def get_customer_by_email(db: Session, email: str):
    return db.query(models.Customer).filter(models.Customer.email == email).first()

def get_customers(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Customer).offset(skip).limit(limit).all()

def create_customer(db: Session, customer: schemas.CustomerCreate):
    existing = get_customer_by_email(db, customer.email)
    if existing:
        raise DuplicateEmailError(customer.email)
    
    db_customer = models.Customer(
        name=customer.name,
        email=customer.email,
        phone=customer.phone,
        address=customer.address
    )
    db.add(db_customer)
    try:
        db.commit()
        db.refresh(db_customer)
        return db_customer
    except IntegrityError:
        db.rollback()
        raise DuplicateEmailError(customer.email)

def update_customer(db: Session, customer_id: int, customer_update: schemas.CustomerUpdate):
    db_customer = get_customer(db, customer_id)
    if not db_customer:
        raise CustomerNotFoundError(customer_id)
    
    update_data = customer_update.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != db_customer.email:
        existing = get_customer_by_email(db, update_data["email"])
        if existing:
            raise DuplicateEmailError(update_data["email"])

    for key, value in update_data.items():
        setattr(db_customer, key, value)
    
    try:
        db.commit()
        db.refresh(db_customer)
        return db_customer
    except IntegrityError:
        db.rollback()
        raise DuplicateEmailError(update_data.get("email", ""))

def delete_customer(db: Session, customer_id: int):
    db_customer = get_customer(db, customer_id)
    if not db_customer:
        raise CustomerNotFoundError(customer_id)
    db.delete(db_customer)
    db.commit()
    return db_customer


# --- ORDER CRUD (TRANSACTION SAFE) ---
def get_order(db: Session, order_id: int):
    return db.query(models.Order).filter(models.Order.id == order_id).first()

def get_orders(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Order).order_by(models.Order.created_at.desc()).offset(skip).limit(limit).all()

def create_order(db: Session, order_in: schemas.OrderCreate):
    # Verify customer exists
    customer = get_customer(db, order_in.customer_id)
    if not customer:
        raise CustomerNotFoundError(order_in.customer_id)
    
    # We will use an explicit nested transaction or savepoint to ensure rollback if stock verification fails
    # Standard DB Session commit handles this at the endpoint level, but we want all or nothing database execution
    total_amount = 0.0
    order_items = []
    
    try:
        # 1. First, create the Order header (so we can get an ID or associate items)
        db_order = models.Order(
            customer_id=order_in.customer_id,
            status="pending",
            total_amount=0.0
        )
        db.add(db_order)
        db.flush()  # gets db_order.id
        
        # 2. Iterate through items to check stock, deduct stock, and calculate prices
        for item in order_in.items:
            # Lock the row for update if we are on PostgreSQL to prevent concurrent race conditions
            # SQLite does not support with_for_update, so fallback if needed
            query = db.query(models.Product).filter(models.Product.id == item.product_id)
            if not db.bind.url.drivername.startswith("sqlite"):
                query = query.with_for_update()
            
            product = query.first()
            if not product:
                raise ProductNotFoundError(item.product_id)
            
            # Check stock
            if product.stock_quantity < item.quantity:
                raise InsufficientStockError(
                    product_name=product.name,
                    sku=product.sku,
                    requested=item.quantity,
                    available=product.stock_quantity
                )
            
            # Deduct stock
            product.stock_quantity -= item.quantity
            
            # Calculate item totals
            item_total = product.price * item.quantity
            total_amount += item_total
            
            # Create order item
            db_item = models.OrderItem(
                order_id=db_order.id,
                product_id=product.id,
                quantity=item.quantity,
                unit_price=product.price
            )
            order_items.append(db_item)
            db.add(db_item)
        
        # 3. Save finalized order amount
        db_order.total_amount = total_amount
        db.commit()
        db.refresh(db_order)
        return db_order
        
    except Exception as e:
        db.rollback()
        raise e

def update_order_status(db: Session, order_id: int, status: str):
    db_order = get_order(db, order_id)
    if not db_order:
        raise Exception(f"Order with ID {order_id} not found.")
    
    current_status = db_order.status
    target_status = status.lower()
    
    if current_status == target_status:
        return db_order
        
    # Transactional stock alterations based on status transitions
    try:
        # A. Transition TO Cancelled -> Restore Stock
        if target_status == "cancelled" and current_status != "cancelled":
            for item in db_order.items:
                product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
                if product:
                    product.stock_quantity += item.quantity
        
        # B. Transition FROM Cancelled -> Deduct Stock again (e.g. reopening order)
        elif current_status == "cancelled" and target_status != "cancelled":
            for item in db_order.items:
                # Lock row if PG
                query = db.query(models.Product).filter(models.Product.id == item.product_id)
                if not db.bind.url.drivername.startswith("sqlite"):
                    query = query.with_for_update()
                product = query.first()
                
                if not product:
                    raise ProductNotFoundError(item.product_id)
                if product.stock_quantity < item.quantity:
                    raise InsufficientStockError(
                        product_name=product.name,
                        sku=product.sku,
                        requested=item.quantity,
                        available=product.stock_quantity
                    )
                product.stock_quantity -= item.quantity
        
        db_order.status = target_status
        db.commit()
        db.refresh(db_order)
        return db_order
    except Exception as e:
        db.rollback()
        raise e


# --- DASHBOARD STATS ---
def get_dashboard_stats(db: Session):
    total_products = db.query(models.Product).count()
    total_customers = db.query(models.Customer).count()
    
    # Exclude cancelled orders from total revenue calculations
    total_orders = db.query(models.Order).count()
    
    # Calculate revenue from completed or pending orders
    revenue_query = db.query(models.Order).filter(models.Order.status != "cancelled")
    total_revenue = sum(o.total_amount for o in revenue_query.all())
    
    # Low stock: items with <= 5 in stock
    low_stock_products_count = db.query(models.Product).filter(models.Product.stock_quantity <= 5).count()
    
    # Recent orders (last 5)
    recent_orders = db.query(models.Order).order_by(models.Order.created_at.desc()).limit(5).all()
    
    return {
        "total_products": total_products,
        "total_customers": total_customers,
        "total_orders": total_orders,
        "total_revenue": total_revenue,
        "low_stock_products_count": low_stock_products_count,
        "recent_orders": recent_orders
    }
