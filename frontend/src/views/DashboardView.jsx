import React from "react";
import { DollarSign, ShoppingBag, Users, AlertTriangle, ArrowRight } from "lucide-react";

export function DashboardView({ stats, onNavigate, products }) {
  if (!stats) return <div className="panel">Loading dashboard data...</div>;

  const lowStockThreshold = 5;
  const lowStockItems = products.filter(p => p.stock_quantity <= lowStockThreshold);
  
  // Format currency
  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD"
    }).format(val);
  };

  // Generate simple chart data based on products
  const topProducts = [...products]
    .sort((a, b) => b.price - a.price)
    .slice(0, 5);

  const maxVal = topProducts.length > 0 ? Math.max(...topProducts.map(p => p.price)) : 100;

  return (
    <div>
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-info">
            <h3>Total Revenue</h3>
            <div className="metric-value">{formatCurrency(stats.total_revenue || 0)}</div>
          </div>
          <div className="metric-icon-box">
            <DollarSign size={24} />
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-info">
            <h3>Orders Processed</h3>
            <div className="metric-value">{stats.total_orders || 0}</div>
          </div>
          <div className="metric-icon-box">
            <ShoppingBag size={24} />
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-info">
            <h3>Total Customers</h3>
            <div className="metric-value">{stats.total_customers || 0}</div>
          </div>
          <div className="metric-icon-box">
            <Users size={24} />
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-info">
            <h3>Low Stock Alerts</h3>
            <div className="metric-value">{stats.low_stock_products_count || 0}</div>
          </div>
          <div className="metric-icon-box">
            <AlertTriangle size={24} />
          </div>
        </div>
      </div>

      <div className="dashboard-detail-grid">
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Product Pricing Distribution (Top Products)</h2>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Unit Price Comparison</span>
          </div>
          
          {topProducts.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
              No products available.
            </div>
          ) : (
            <div className="chart-container">
              {topProducts.map(p => {
                const heightPercentage = Math.max(10, (p.price / maxVal) * 80);
                return (
                  <div key={p.id} className="chart-bar-wrapper">
                    <div 
                      className="chart-bar" 
                      style={{ height: `${heightPercentage}%` }}
                    >
                      <div className="chart-tooltip">
                        {p.name}: {formatCurrency(p.price)}
                      </div>
                    </div>
                    <div className="chart-label" style={{ maxWidth: "70px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {p.name}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Low Stock Alert</h2>
            <button 
              className="btn-icon" 
              onClick={() => onNavigate("products")} 
              title="Manage Products"
            >
              <ArrowRight size={18} />
            </button>
          </div>
          
          <div className="stat-list">
            {lowStockItems.length === 0 ? (
              <div style={{ padding: "20px 0", textAlign: "center", color: "var(--text-muted)", fontSize: "0.9rem" }}>
                ✓ All items are adequately stocked!
              </div>
            ) : (
              lowStockItems.slice(0, 5).map(item => (
                <div key={item.id} className="stat-item">
                  <div>
                    <div className="stat-title">{item.name}</div>
                    <div className="stat-subtitle">SKU: {item.sku}</div>
                  </div>
                  <div className="stock-badge stock-low" style={{ fontSize: "0.95rem" }}>
                    {item.stock_quantity} left
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: "24px" }}>
        <div className="panel-header">
          <h2 className="panel-title">Recent Activity</h2>
          <button 
            className="btn-icon" 
            onClick={() => onNavigate("orders")} 
            title="View All Orders"
          >
            <ArrowRight size={18} />
          </button>
        </div>
        
        <div className="table-container">
          {(!stats.recent_orders || stats.recent_orders.length === 0) ? (
            <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
              No orders placed yet.
            </div>
          ) : (
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_orders.slice(0, 5).map(o => (
                  <tr key={o.id}>
                    <td style={{ fontWeight: 600 }}>#ORD-{String(o.id).padStart(4, "0")}</td>
                    <td>{o.customer?.name}</td>
                    <td>{new Date(o.created_at).toLocaleDateString()}</td>
                    <td style={{ fontWeight: 600, color: "var(--success)" }}>{formatCurrency(o.total_amount)}</td>
                    <td>
                      <span className={`badge badge-${o.status}`}>
                        {o.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
