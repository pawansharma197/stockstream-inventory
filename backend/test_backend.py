import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base
from app import crud, schemas, models

# Setup an in-memory SQLite database for unit tests
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

@pytest.fixture(name="db")
def db_fixture():
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL, 
        connect_args={"check_same_thread": False}
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


# 1. Product Tests
def test_create_and_get_product(db):
    product_in = schemas.ProductCreate(
        sku="TEST-SKU-1",
        name="Test Widget",
        description="A great widget",
        price=19.99,
        stock_quantity=10
    )
    product = crud.create_product(db, product_in)
    assert product.id is not None
    assert product.sku == "TEST-SKU-1"
    assert product.stock_quantity == 10

    fetched = crud.get_product(db, product.id)
    assert fetched is not None
    assert fetched.sku == "TEST-SKU-1"


def test_duplicate_sku_rejection(db):
    p1 = schemas.ProductCreate(
        sku="TEST-DUPE",
        name="Widget A",
        price=10.0,
        stock_quantity=5
    )
    p2 = schemas.ProductCreate(
        sku="TEST-DUPE",
        name="Widget B",
        price=12.5,
        stock_quantity=3
    )
    crud.create_product(db, p1)
    with pytest.raises(crud.DuplicateSKUError):
        crud.create_product(db, p2)


# 2. Customer Tests
def test_create_customer(db):
    cust_in = schemas.CustomerCreate(
        name="John Doe",
        email="john@example.com",
        phone="1234567890",
        address="123 Main St"
    )
    cust = crud.create_customer(db, cust_in)
    assert cust.id is not None
    assert cust.email == "john@example.com"


def test_duplicate_email_rejection(db):
    c1 = schemas.CustomerCreate(name="User A", email="dupe@example.com")
    c2 = schemas.CustomerCreate(name="User B", email="dupe@example.com")
    crud.create_customer(db, c1)
    with pytest.raises(crud.DuplicateEmailError):
        crud.create_customer(db, c2)


# 3. Order & Stock Validation Tests
def test_create_successful_order(db):
    # Setup: Create product and customer
    prod = crud.create_product(db, schemas.ProductCreate(
        sku="PROD-1", name="Product 1", price=10.0, stock_quantity=15
    ))
    cust = crud.create_customer(db, schemas.CustomerCreate(
        name="Customer 1", email="c1@example.com"
    ))

    # Action: Create order
    order_in = schemas.OrderCreate(
        customer_id=cust.id,
        items=[
            schemas.OrderItemCreate(product_id=prod.id, quantity=5)
        ]
    )
    order = crud.create_order(db, order_in)

    # Verification
    assert order.id is not None
    assert order.status == "pending"
    assert order.total_amount == 50.0  # 10.0 * 5
    assert len(order.items) == 1
    assert order.items[0].quantity == 5
    assert order.items[0].unit_price == 10.0

    # Stock quantity verification
    db.refresh(prod)
    assert prod.stock_quantity == 10  # 15 - 5


def test_order_insufficient_stock_rollback(db):
    # Setup
    prod = crud.create_product(db, schemas.ProductCreate(
        sku="PROD-LOW", name="Product Low Stock", price=100.0, stock_quantity=2
    ))
    cust = crud.create_customer(db, schemas.CustomerCreate(
        name="Customer 2", email="c2@example.com"
    ))

    # Action: Attempt order of 3 (available is 2)
    order_in = schemas.OrderCreate(
        customer_id=cust.id,
        items=[
            schemas.OrderItemCreate(product_id=prod.id, quantity=3)
        ]
    )

    # Verification: Exception is raised
    with pytest.raises(crud.InsufficientStockError) as exc_info:
        crud.create_order(db, order_in)
    
    assert "Insufficient stock" in str(exc_info.value)
    
    # Verification: Transaction rolled back, stock remains 2
    db.refresh(prod)
    assert prod.stock_quantity == 2
    
    # Verification: No order was created
    orders_count = db.query(models.Order).count()
    assert orders_count == 0


def test_order_cancellation_restores_stock(db):
    # Setup
    prod = crud.create_product(db, schemas.ProductCreate(
        sku="PROD-3", name="Product 3", price=5.0, stock_quantity=10
    ))
    cust = crud.create_customer(db, schemas.CustomerCreate(
        name="Customer 3", email="c3@example.com"
    ))
    
    order = crud.create_order(db, schemas.OrderCreate(
        customer_id=cust.id,
        items=[schemas.OrderItemCreate(product_id=prod.id, quantity=4)]
    ))
    
    db.refresh(prod)
    assert prod.stock_quantity == 6  # 10 - 4
    
    # Action: Cancel order
    crud.update_order_status(db, order.id, "cancelled")
    
    # Verification: Stock restored to 10
    db.refresh(prod)
    assert prod.stock_quantity == 10
    
    # Action: Attempt to set status back to pending
    crud.update_order_status(db, order.id, "pending")
    
    # Verification: Stock is deducted again
    db.refresh(prod)
    assert prod.stock_quantity == 6
