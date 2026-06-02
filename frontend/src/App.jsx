import React, { useState, useEffect } from "react";
import { api } from "./api";
import { DashboardView } from "./views/DashboardView";
import { ProductsView } from "./views/ProductsView";
import { CustomersView } from "./views/CustomersView";
import { OrdersView } from "./views/OrdersView";
import { LayoutDashboard, Package, Users, Receipt, RefreshCw } from "lucide-react";
import "./App.css";

function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  
  // Data States
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Toast Notifications State
  const [toasts, setToasts] = useState([]); // [{id, message, type}]

  // Add a toast notification
  const addToast = (message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    
    // Auto-dismiss after 4 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Load all data
  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [prodsData, custData, ordsData, statsData] = await Promise.all([
        api.getProducts(),
        api.getCustomers(),
        api.getOrders(),
        api.getStats()
      ]);
      setProducts(prodsData || []);
      setCustomers(custData || []);
      setOrders(ordsData || []);
      setStats(statsData || null);
    } catch (err) {
      console.error("Error loading system data:", err);
      addToast(`Error loading data: ${err.message}`, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // --- PRODUCT ACTIONS ---
  const handleAddProduct = async (data) => {
    try {
      await api.createProduct(data);
      addToast("Product added successfully!");
      loadData(true);
      return true;
    } catch (err) {
      addToast(err.message, "error");
      return false;
    }
  };

  const handleEditProduct = async (id, data) => {
    try {
      await api.updateProduct(id, data);
      addToast("Product updated successfully!");
      loadData(true);
      return true;
    } catch (err) {
      addToast(err.message, "error");
      return false;
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      await api.deleteProduct(id);
      addToast("Product deleted successfully!");
      loadData(true);
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  // --- CUSTOMER ACTIONS ---
  const handleAddCustomer = async (data) => {
    try {
      await api.createCustomer(data);
      addToast("Customer registered successfully!");
      loadData(true);
      return true;
    } catch (err) {
      addToast(err.message, "error");
      return false;
    }
  };

  const handleEditCustomer = async (id, data) => {
    try {
      await api.updateCustomer(id, data);
      addToast("Customer details updated successfully!");
      loadData(true);
      return true;
    } catch (err) {
      addToast(err.message, "error");
      return false;
    }
  };

  const handleDeleteCustomer = async (id) => {
    if (!window.confirm("Are you sure you want to delete this customer? This will delete their orders as well.")) return;
    try {
      await api.deleteCustomer(id);
      addToast("Customer deleted successfully!");
      loadData(true);
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  // --- ORDER ACTIONS ---
  const handleCreateOrder = async (data) => {
    try {
      await api.createOrder(data);
      addToast("Order placed successfully!");
      loadData(true);
      return true;
    } catch (err) {
      addToast(err.message, "error");
      return false;
    }
  };

  const handleUpdateOrderStatus = async (id, status) => {
    try {
      await api.updateOrderStatus(id, status);
      addToast(`Order status updated to ${status}.`);
      loadData(true);
    } catch (err) {
      addToast(err.message, "error");
    }
  };

  // Render view content based on selected tab
  const renderViewContent = () => {
    if (loading) {
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px", alignItems: "center", justifyContent: "center", padding: "100px 0" }}>
          <RefreshCw className="logo-icon" style={{ animation: "spin 2s linear infinite" }} size={48} />
          <p style={{ color: "var(--text-secondary)" }}>Fetching inventory dashboard records...</p>
        </div>
      );
    }

    switch (activeTab) {
      case "dashboard":
        return <DashboardView stats={stats} products={products} onNavigate={setActiveTab} />;
      case "products":
        return (
          <ProductsView 
            products={products} 
            onAdd={handleAddProduct} 
            onEdit={handleEditProduct} 
            onDelete={handleDeleteProduct} 
          />
        );
      case "customers":
        return (
          <CustomersView 
            customers={customers} 
            orders={orders}
            onAdd={handleAddCustomer} 
            onEdit={handleEditCustomer} 
            onDelete={handleDeleteCustomer} 
          />
        );
      case "orders":
        return (
          <OrdersView 
            orders={orders} 
            products={products}
            customers={customers}
            onCreateOrder={handleCreateOrder} 
            onUpdateStatus={handleUpdateOrderStatus} 
          />
        );
      default:
        return <div>View not found.</div>;
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="logo-section">
          <Package className="logo-icon" size={28} />
          <h1 className="logo-text">STOCKSTREAM</h1>
        </div>

        <nav>
          <ul className="nav-links">
            <li 
              className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`}
              onClick={() => setActiveTab("dashboard")}
            >
              <LayoutDashboard size={18} />
              Dashboard
            </li>
            <li 
              className={`nav-item ${activeTab === "products" ? "active" : ""}`}
              onClick={() => setActiveTab("products")}
            >
              <Package size={18} />
              Products
            </li>
            <li 
              className={`nav-item ${activeTab === "customers" ? "active" : ""}`}
              onClick={() => setActiveTab("customers")}
            >
              <Users size={18} />
              Customers
            </li>
            <li 
              className={`nav-item ${activeTab === "orders" ? "active" : ""}`}
              onClick={() => setActiveTab("orders")}
            >
              <Receipt size={18} />
              Orders
            </li>
          </ul>
        </nav>

        <div style={{ marginTop: "auto", padding: "12px", borderTop: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontWeight: 500 }}>API Server</span>
          <span 
            className="badge" 
            style={{ 
              backgroundColor: "var(--success-glow)", 
              color: "var(--success)", 
              padding: "2px 8px", 
              fontSize: "0.7rem" 
            }}
          >
            ● Connected
          </span>
        </div>
      </aside>

      {/* Main Panel Area */}
      <main className="main-content">
        <div className="header-section">
          <div>
            <h1 className="header-title" style={{ textTransform: "capitalize" }}>{activeTab} Management</h1>
            <p className="header-subtitle">
              {activeTab === "dashboard" && "Real-time metrics, low stock indicators, and pricing chart."}
              {activeTab === "products" && "Add, modify, filter, and track product catalog inventory."}
              {activeTab === "customers" && "Manage customer relations (CRM), contact profiles, and orders."}
              {activeTab === "orders" && "Create transactional stock-validated invoices and manage statuses."}
            </p>
          </div>
          
          <button 
            className="btn btn-secondary" 
            onClick={() => loadData()}
            disabled={loading}
            style={{ display: "flex", gap: "8px", alignItems: "center" }}
          >
            <RefreshCw size={14} style={{ animation: loading ? "spin 2s linear infinite" : "none" }} />
            Sync Records
          </button>
        </div>

        {renderViewContent()}
      </main>

      {/* Toast Notifications */}
      <div className="toasts-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
