import React, { useState } from "react";
import { Plus, Search, Eye, AlertCircle, Trash2, ShoppingCart, Ban } from "lucide-react";

export function OrdersView({ orders, products, customers, onCreateOrder, onUpdateStatus }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  // Wizard state
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [wizardItems, setWizardItems] = useState([]); // [{product_id, quantity}]
  
  // Active row builder state
  const [currentItem, setCurrentItem] = useState({ product_id: "", quantity: 1 });
  const [stockWarning, setStockWarning] = useState("");

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD"
    }).format(val);
  };

  const handleOpenWizard = () => {
    setSelectedCustomerId("");
    setWizardItems([]);
    setCurrentItem({ product_id: "", quantity: 1 });
    setStockWarning("");
    setIsWizardOpen(true);
  };

  // When adding an item to the wizard list
  const handleAddWizardItem = () => {
    if (!currentItem.product_id) return;
    
    const prodId = parseInt(currentItem.product_id);
    const qty = parseInt(currentItem.quantity);
    const product = products.find(p => p.id === prodId);
    
    if (!product) return;

    // Check stock
    if (product.stock_quantity < qty) {
      setStockWarning(`Only ${product.stock_quantity} units available for ${product.name}`);
      return;
    }

    // Check if product is already in wizard items
    const existingIndex = wizardItems.findIndex(item => item.product_id === prodId);
    if (existingIndex >= 0) {
      const newQty = wizardItems[existingIndex].quantity + qty;
      if (product.stock_quantity < newQty) {
        setStockWarning(`Cannot add more. Cumulative quantity (${newQty}) exceeds stock (${product.stock_quantity})`);
        return;
      }
      const updated = [...wizardItems];
      updated[existingIndex].quantity = newQty;
      setWizardItems(updated);
    } else {
      setWizardItems([...wizardItems, { product_id: prodId, quantity: qty }]);
    }

    // reset item input
    setCurrentItem({ product_id: "", quantity: 1 });
    setStockWarning("");
  };

  const handleRemoveWizardItem = (index) => {
    const updated = [...wizardItems];
    updated.splice(index, 1);
    setWizardItems(updated);
  };

  const handleWizardProductChange = (e) => {
    const prodId = e.target.value;
    setCurrentItem({ ...currentItem, product_id: prodId });
    
    if (!prodId) {
      setStockWarning("");
      return;
    }
    
    const product = products.find(p => p.id === parseInt(prodId));
    if (product) {
      if (product.stock_quantity === 0) {
        setStockWarning(`❌ ${product.name} is completely out of stock.`);
      } else if (product.stock_quantity < currentItem.quantity) {
        setStockWarning(`⚠️ Stock is low. Only ${product.stock_quantity} available.`);
      } else {
        setStockWarning("");
      }
    }
  };

  const handleWizardQuantityChange = (e) => {
    const qty = parseInt(e.target.value) || 1;
    setCurrentItem({ ...currentItem, quantity: qty });

    if (!currentItem.product_id) return;
    const product = products.find(p => p.id === parseInt(currentItem.product_id));
    if (product) {
      if (product.stock_quantity < qty) {
        setStockWarning(`⚠️ Only ${product.stock_quantity} units available.`);
      } else {
        setStockWarning("");
      }
    }
  };

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    if (!selectedCustomerId) return;
    if (wizardItems.length === 0) return;

    const orderData = {
      customer_id: parseInt(selectedCustomerId),
      items: wizardItems.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity
      }))
    };

    onCreateOrder(orderData).then(success => {
      if (success) {
        setIsWizardOpen(false);
      }
    });
  };

  // Calculate Running Total
  const runningTotal = wizardItems.reduce((sum, item) => {
    const p = products.find(prod => prod.id === item.product_id);
    return sum + (p ? p.price * item.quantity : 0);
  }, 0);

  // Filter orders
  const filteredOrders = orders.filter(o => {
    const customerName = o.customer?.name || "";
    const orderIdStr = `#ORD-${String(o.id).padStart(4, "0")}`;
    return (
      customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      orderIdStr.includes(searchTerm)
    );
  });

  const getSelectedOrderDetails = () => {
    return orders.find(o => o.id === selectedOrderId);
  };

  return (
    <div>
      <div className="panel" style={{ padding: "16px 24px", marginBottom: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          
          <div style={{ display: "flex", gap: "12px", flexGrow: 1, maxWidth: "500px", position: "relative" }}>
            <Search style={{ position: "absolute", left: "14px", top: "14px", color: "var(--text-muted)" }} size={18} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Search orders by ID or Customer..."
              style={{ paddingLeft: "42px" }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <button className="btn btn-primary" onClick={handleOpenWizard}>
            <Plus size={18} /> Create Order
          </button>

        </div>
      </div>

      <div className="dashboard-detail-grid" style={{ gridTemplateColumns: selectedOrderId ? "1.4fr 1.6fr" : "1fr" }}>
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Order Directory</h2>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Select a row to see order items</span>
          </div>

          <div className="table-container">
            {filteredOrders.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
                No orders registered.
              </div>
            ) : (
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer Name</th>
                    <th>Date Placed</th>
                    <th>Total Amount</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map(o => (
                    <tr 
                      key={o.id} 
                      onClick={() => setSelectedOrderId(o.id)}
                      style={{ 
                        cursor: "pointer", 
                        backgroundColor: selectedOrderId === o.id ? "rgba(59, 130, 246, 0.05)" : "transparent"
                      }}
                    >
                      <td style={{ fontWeight: 600 }}>#ORD-{String(o.id).padStart(4, "0")}</td>
                      <td style={{ fontWeight: 500 }}>{o.customer?.name}</td>
                      <td style={{ color: "var(--text-secondary)" }}>{new Date(o.created_at).toLocaleDateString()}</td>
                      <td style={{ fontWeight: 600, color: "var(--success)" }}>{formatCurrency(o.total_amount)}</td>
                      <td>
                        <span className={`badge badge-${o.status}`}>
                          {o.status}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                          <button className="btn-icon" onClick={() => setSelectedOrderId(o.id)} title="View items">
                            <Eye size={16} />
                          </button>
                          {o.status !== "cancelled" && (
                            <button className="btn-icon delete" onClick={() => onUpdateStatus(o.id, "cancelled")} title="Cancel Order">
                              <Ban size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {selectedOrderId && (
          <div className="panel">
            {(() => {
              const order = getSelectedOrderDetails();
              if (!order) return <div>No details loaded for order.</div>;

              return (
                <div>
                  <div className="panel-header">
                    <div>
                      <h2 className="panel-title" style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <span>Order #ORD-{String(order.id).padStart(4, "0")}</span>
                        <span className={`badge badge-${order.status}`} style={{ transform: "scale(0.85)" }}>
                          {order.status}
                        </span>
                      </h2>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "4px" }}>
                        Placed on {new Date(order.created_at).toLocaleString()}
                      </div>
                    </div>
                    <button className="modal-close" onClick={() => setSelectedOrderId(null)}>&times;</button>
                  </div>

                  <div style={{ marginBottom: "24px", padding: "16px", backgroundColor: "var(--bg-tertiary)", borderRadius: "var(--border-radius-sm)", border: "1px solid var(--border-color)" }}>
                    <h4 style={{ fontSize: "0.85rem", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "8px", fontWeight: 600 }}>Customer Details</h4>
                    <div style={{ fontSize: "0.9rem" }}>
                      <div style={{ fontWeight: 600 }}>{order.customer?.name}</div>
                      <div style={{ color: "var(--text-secondary)" }}>{order.customer?.email}</div>
                      {order.customer?.phone && <div style={{ color: "var(--text-secondary)" }}>{order.customer.phone}</div>}
                      {order.customer?.address && <div style={{ marginTop: "6px", fontSize: "0.85rem", color: "var(--text-muted)" }}>📍 {order.customer.address}</div>}
                    </div>
                  </div>

                  <h3 style={{ fontSize: "1rem", marginBottom: "12px", fontWeight: 600 }}>Order Items</h3>
                  <div className="table-container">
                    <table className="custom-table" style={{ fontSize: "0.85rem" }}>
                      <thead>
                        <tr>
                          <th>Item SKU</th>
                          <th>Product Name</th>
                          <th>Price</th>
                          <th>Qty</th>
                          <th style={{ textAlign: "right" }}>Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.items.map(item => (
                          <tr key={item.id}>
                            <td style={{ color: "var(--primary)", fontWeight: 600 }}>{item.product?.sku}</td>
                            <td>{item.product?.name}</td>
                            <td>{formatCurrency(item.unit_price)}</td>
                            <td>{item.quantity}</td>
                            <td style={{ textAlign: "right", fontWeight: 600 }}>
                              {formatCurrency(item.unit_price * item.quantity)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "24px", paddingTop: "16px", borderTop: "1px solid var(--border-color)" }}>
                    <div style={{ fontSize: "1.1rem", fontWeight: 600 }}>Total Order Value</div>
                    <div style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--success)" }}>
                      {formatCurrency(order.total_amount)}
                    </div>
                  </div>

                  {order.status !== "cancelled" && (
                    <div style={{ marginTop: "24px", display: "flex", gap: "12px", justifyContent: "flex-end" }}>
                      <button 
                        className="btn btn-secondary btn-danger" 
                        onClick={() => onUpdateStatus(order.id, "cancelled")}
                      >
                        <Ban size={16} /> Cancel Order & Restore Stock
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Checkout Wizard Dialog */}
      {isWizardOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "750px", width: "90%" }}>
            <div className="modal-header">
              <h3 className="panel-title" style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <ShoppingCart size={20} className="logo-icon" /> New Order Checkout Wizard
              </h3>
              <button className="modal-close" onClick={() => setIsWizardOpen(false)}>&times;</button>
            </div>

            <form onSubmit={handlePlaceOrder}>
              <div className="order-wizard-grid">
                
                {/* Left side: Selections */}
                <div>
                  <div className="form-group">
                    <label className="form-label">Select Customer</label>
                    <select 
                      className="form-select" 
                      required 
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                    >
                      <option value="">-- Choose Customer --</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ padding: "16px", backgroundColor: "var(--bg-primary)", borderRadius: "var(--border-radius-sm)", border: "1px solid var(--border-color)", marginTop: "24px" }}>
                    <h4 style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "12px" }}>Add Product Item</h4>
                    
                    <div className="form-group">
                      <select 
                        className="form-select" 
                        value={currentItem.product_id}
                        onChange={handleWizardProductChange}
                      >
                        <option value="">-- Choose Product --</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name} - ${p.price.toFixed(2)} (Stock: {p.stock_quantity})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label" style={{ fontSize: "0.75rem" }}>Quantity</label>
                        <input 
                          type="number" 
                          min="1" 
                          className="form-input" 
                          value={currentItem.quantity}
                          onChange={handleWizardQuantityChange}
                        />
                      </div>
                      <div style={{ display: "flex", alignItems: "flex-end", paddingBottom: "20px" }}>
                        <button 
                          type="button" 
                          className="btn btn-secondary" 
                          onClick={handleAddWizardItem}
                          disabled={!currentItem.product_id}
                          style={{ width: "100%" }}
                        >
                          Add To Order
                        </button>
                      </div>
                    </div>

                    {stockWarning && (
                      <div className="stock-warning" style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <AlertCircle size={14} /> {stockWarning}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right side: Items Cart */}
                <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <h4 style={{ fontSize: "0.9rem", fontWeight: 600, marginBottom: "12px", borderBottom: "1px solid var(--border-color)", paddingBottom: "6px" }}>
                      Order Items Basket
                    </h4>
                    
                    <div className="wizard-items-list">
                      {wizardItems.length === 0 ? (
                        <div style={{ textAlign: "center", color: "var(--text-muted)", padding: "40px 0", fontSize: "0.9rem" }}>
                          Your order basket is currently empty.
                        </div>
                      ) : (
                        wizardItems.map((item, idx) => {
                          const p = products.find(prod => prod.id === item.product_id);
                          if (!p) return null;
                          return (
                            <div key={idx} className="wizard-item-row">
                              <div>
                                <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>{p.name}</div>
                                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>SKU: {p.sku}</div>
                              </div>
                              <div style={{ fontSize: "0.85rem" }}>Qty: {item.quantity}</div>
                              <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                                {formatCurrency(p.price * item.quantity)}
                              </div>
                              <button 
                                type="button" 
                                className="btn-icon delete" 
                                onClick={() => handleRemoveWizardItem(idx)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="order-total-bar">
                      <span style={{ fontSize: "0.9rem", color: "var(--text-secondary)", fontWeight: 500 }}>Total Price</span>
                      <span className="order-total-val">{formatCurrency(runningTotal)}</span>
                    </div>

                    <div className="modal-actions">
                      <button type="button" className="btn btn-secondary" onClick={() => setIsWizardOpen(false)}>
                        Cancel
                      </button>
                      <button 
                        type="submit" 
                        className="btn btn-primary"
                        disabled={!selectedCustomerId || wizardItems.length === 0}
                      >
                        ✓ Submit Transaction
                      </button>
                    </div>
                  </div>

                </div>

              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
