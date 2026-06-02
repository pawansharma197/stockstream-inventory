import React, { useState } from "react";
import { Plus, Search, Edit2, Trash2, Eye, EyeOff } from "lucide-react";

export function CustomersView({ customers, orders, onAdd, onEdit, onDelete }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  
  // Form State
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: ""
  });

  const handleOpenAdd = () => {
    setEditingCustomer(null);
    setFormData({ name: "", email: "", phone: "", address: "" });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c, e) => {
    e.stopPropagation(); // prevent opening details panel
    setEditingCustomer(c);
    setFormData({
      name: c.name,
      email: c.email,
      phone: c.phone || "",
      address: c.address || ""
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      name: formData.name,
      email: formData.email,
      phone: formData.phone || null,
      address: formData.address || null
    };

    if (editingCustomer) {
      onEdit(editingCustomer.id, data).then((success) => {
        if (success) setIsModalOpen(false);
      });
    } else {
      onAdd(data).then((success) => {
        if (success) setIsModalOpen(false);
      });
    }
  };

  const toggleDetails = (id) => {
    if (selectedCustomerId === id) {
      setSelectedCustomerId(null);
    } else {
      setSelectedCustomerId(id);
    }
  };

  // Filter customers
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Find selected customer order details
  const getCustomerOrders = (id) => {
    return orders.filter(o => o.customer_id === id);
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
              placeholder="Search customers by Name or Email..."
              style={{ paddingLeft: "42px" }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <button className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={18} /> Add Customer
          </button>

        </div>
      </div>

      <div className="dashboard-detail-grid" style={{ gridTemplateColumns: selectedCustomerId ? "1.4fr 1.6fr" : "1fr" }}>
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Customer Database</h2>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Select a row to see order history</span>
          </div>
          
          <div className="table-container">
            {filteredCustomers.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
                No customers registered.
              </div>
            ) : (
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map(c => (
                    <tr 
                      key={c.id} 
                      onClick={() => toggleDetails(c.id)}
                      style={{ 
                        cursor: "pointer", 
                        backgroundColor: selectedCustomerId === c.id ? "rgba(59, 130, 246, 0.05)" : "transparent"
                      }}
                    >
                      <td style={{ fontWeight: 600 }}>{c.name}</td>
                      <td style={{ color: "var(--text-secondary)" }}>{c.email}</td>
                      <td>{c.phone || "—"}</td>
                      <td style={{ textAlign: "right" }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                          <button className="btn-icon" onClick={() => toggleDetails(c.id)} title="View Details">
                            {selectedCustomerId === c.id ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                          <button className="btn-icon" onClick={(e) => handleOpenEdit(c, e)} title="Edit">
                            <Edit2 size={16} />
                          </button>
                          <button className="btn-icon delete" onClick={() => onDelete(c.id)} title="Delete">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {selectedCustomerId && (
          <div className="panel">
            {(() => {
              const customer = customers.find(c => c.id === selectedCustomerId);
              if (!customer) return <div>No customer details loaded.</div>;
              const customerOrders = getCustomerOrders(customer.id);
              const totalAmountSpent = customerOrders
                .filter(o => o.status !== "cancelled")
                .reduce((sum, o) => sum + o.total_amount, 0);

              return (
                <div>
                  <div className="panel-header">
                    <h2 className="panel-title">Overview for {customer.name}</h2>
                    <button className="modal-close" onClick={() => setSelectedCustomerId(null)}>&times;</button>
                  </div>
                  
                  <div style={{ marginBottom: "24px", padding: "16px", backgroundColor: "var(--bg-tertiary)", borderRadius: "var(--border-radius-sm)" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", fontSize: "0.9rem" }}>
                      <div>
                        <span style={{ color: "var(--text-muted)" }}>Address:</span>
                        <div style={{ marginTop: "4px", fontWeight: 500 }}>{customer.address || "No address supplied"}</div>
                      </div>
                      <div>
                        <span style={{ color: "var(--text-muted)" }}>Customer Value:</span>
                        <div style={{ marginTop: "4px", fontWeight: 700, color: "var(--success)", fontSize: "1.1rem" }}>
                          ${totalAmountSpent.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <h3 style={{ fontSize: "1rem", marginBottom: "12px", fontWeight: 600 }}>Order History ({customerOrders.length})</h3>
                  
                  {customerOrders.length === 0 ? (
                    <div style={{ color: "var(--text-muted)", padding: "20px 0", textAlign: "center" }}>
                      No orders registered for this customer.
                    </div>
                  ) : (
                    <div className="table-container" style={{ maxHeight: "250px", overflowY: "auto" }}>
                      <table className="custom-table" style={{ fontSize: "0.85rem" }}>
                        <thead>
                          <tr>
                            <th>Order ID</th>
                            <th>Date</th>
                            <th>Total</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {customerOrders.map(o => (
                            <tr key={o.id}>
                              <td style={{ fontWeight: 600 }}>#ORD-{String(o.id).padStart(4, "0")}</td>
                              <td>{new Date(o.created_at).toLocaleDateString()}</td>
                              <td style={{ fontWeight: 600 }}>${o.total_amount.toFixed(2)}</td>
                              <td>
                                <span className={`badge badge-${o.status}`} style={{ transform: "scale(0.85)" }}>
                                  {o.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="panel-title">{editingCustomer ? "Edit Customer" : "Add New Customer"}</h3>
              <button className="modal-close" onClick={() => setIsModalOpen(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required 
                  placeholder="e.g. John Doe"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address (Unique)</label>
                <input 
                  type="email" 
                  className="form-input" 
                  required 
                  placeholder="e.g. john@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input 
                  type="tel" 
                  className="form-input" 
                  placeholder="e.g. +1 (555) 019-2834"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Shipping Address</label>
                <textarea 
                  className="form-textarea" 
                  placeholder="e.g. 123 Main St, Springfield, OR 97477"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCustomer ? "Save Changes" : "Register Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
