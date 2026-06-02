import React, { useState } from "react";
import { Plus, Search, Edit2, Trash2 } from "lucide-react";

export function ProductsView({ products, onAdd, onEdit, onDelete }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStock, setFilterStock] = useState("all"); // all, low, out
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  
  // Form State
  const [formData, setFormData] = useState({
    sku: "",
    name: "",
    description: "",
    price: "",
    stock_quantity: ""
  });

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormData({ sku: "", name: "", description: "", price: "", stock_quantity: "" });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p) => {
    setEditingProduct(p);
    setFormData({
      sku: p.sku,
      name: p.name,
      description: p.description || "",
      price: String(p.price),
      stock_quantity: String(p.stock_quantity)
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      sku: formData.sku,
      name: formData.name,
      description: formData.description || null,
      price: parseFloat(formData.price),
      stock_quantity: parseInt(formData.stock_quantity)
    };
    
    if (editingProduct) {
      onEdit(editingProduct.id, data).then((success) => {
        if (success) setIsModalOpen(false);
      });
    } else {
      onAdd(data).then((success) => {
        if (success) setIsModalOpen(false);
      });
    }
  };

  // Filter products
  const filteredProducts = products.filter(p => {
    const matchesSearch = 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      p.sku.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (filterStock === "low") {
      return matchesSearch && p.stock_quantity > 0 && p.stock_quantity <= 5;
    } else if (filterStock === "out") {
      return matchesSearch && p.stock_quantity === 0;
    }
    return matchesSearch;
  });

  return (
    <div>
      <div className="panel" style={{ padding: "16px 24px", marginBottom: "24px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", justifyContent: "space-between", alignItems: "center" }}>
          
          <div style={{ display: "flex", gap: "12px", flexGrow: 1, maxWidth: "500px", position: "relative" }}>
            <Search style={{ position: "absolute", left: "14px", top: "14px", color: "var(--text-muted)" }} size={18} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Search products by SKU or Name..."
              style={{ paddingLeft: "42px" }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <select 
              className="form-select" 
              value={filterStock}
              onChange={(e) => setFilterStock(e.target.value)}
              style={{ width: "160px" }}
            >
              <option value="all">All Inventory</option>
              <option value="low">⚠️ Low Stock (≤ 5)</option>
              <option value="out">❌ Out of Stock</option>
            </select>

            <button className="btn btn-primary" onClick={handleOpenAdd}>
              <Plus size={18} /> Add Product
            </button>
          </div>

        </div>
      </div>

      <div className="panel">
        <div className="table-container">
          {filteredProducts.length === 0 ? (
            <div style={{ textAlign: "center", padding: "60px", color: "var(--text-muted)" }}>
              No products found matching your search.
            </div>
          ) : (
            <table className="custom-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product Name</th>
                  <th>Description</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600, color: "var(--primary)" }}>{p.sku}</td>
                    <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td style={{ color: "var(--text-secondary)", fontSize: "0.85rem", maxWidth: "250px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {p.description || "—"}
                    </td>
                    <td style={{ fontWeight: 600 }}>${p.price.toFixed(2)}</td>
                    <td>
                      {p.stock_quantity === 0 ? (
                        <span className="stock-badge stock-out">Out of Stock (0)</span>
                      ) : p.stock_quantity <= 5 ? (
                        <span className="stock-badge stock-low">Low Stock ({p.stock_quantity})</span>
                      ) : (
                        <span className="stock-badge stock-ok">{p.stock_quantity} available</span>
                      )}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                        <button className="btn-icon" onClick={() => handleOpenEdit(p)} title="Edit">
                          <Edit2 size={16} />
                        </button>
                        <button className="btn-icon delete" onClick={() => onDelete(p.id)} title="Delete">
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

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="panel-title">{editingProduct ? "Edit Product" : "Add New Product"}</h3>
              <button className="modal-close" onClick={() => setIsModalOpen(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Product SKU (Unique)</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required 
                  placeholder="e.g. WDG-NEON-01"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required 
                  placeholder="e.g. Neon Widget"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-textarea" 
                  placeholder="Optional product description..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Unit Price ($)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    min="0.01" 
                    className="form-input" 
                    required 
                    placeholder="19.99"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Initial Stock</label>
                  <input 
                    type="number" 
                    min="0" 
                    className="form-input" 
                    required 
                    placeholder="100"
                    value={formData.stock_quantity}
                    onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
