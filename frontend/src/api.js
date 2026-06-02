const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  const response = await fetch(url, { ...options, headers });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: "Unknown error occurred" }));
    throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
  }
  
  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  // Dashboard
  getStats: () => request("/dashboard/stats"),

  // Products
  getProducts: () => request("/products/"),
  getProduct: (id) => request(`/products/${id}`),
  createProduct: (data) => request("/products/", { method: "POST", body: JSON.stringify(data) }),
  updateProduct: (id, data) => request(`/products/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteProduct: (id) => request(`/products/${id}`, { method: "DELETE" }),

  // Customers
  getCustomers: () => request("/customers/"),
  getCustomer: (id) => request(`/customers/${id}`),
  createCustomer: (data) => request("/customers/", { method: "POST", body: JSON.stringify(data) }),
  updateCustomer: (id, data) => request(`/customers/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteCustomer: (id) => request(`/customers/${id}`, { method: "DELETE" }),

  // Orders
  getOrders: () => request("/orders/"),
  getOrder: (id) => request(`/orders/${id}`),
  createOrder: (data) => request("/orders/", { method: "POST", body: JSON.stringify(data) }),
  updateOrderStatus: (id, status) => request(`/orders/${id}/status`, { 
    method: "PUT", 
    body: JSON.stringify({ status }) 
  }),
};
