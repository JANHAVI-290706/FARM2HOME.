import api from "./api";

const farmerService = {
  getDashboard: () => api.get("/farmer/dashboard"),

  getProfile: () => api.get("/farmer/profile"),
  updateProfile: (data) => api.put("/farmer/profile", data),

  getProducts: () => api.get("/farmer/products"),
  addProduct: (product) => api.post("/farmer/products", product),
  updateProduct: (id, product) =>
    api.put("/farmer/products/" + id, product),
  deleteProduct: (id) =>
    api.delete("/farmer/products/" + id),

  getOrders: () => api.get("/farmer/orders"),
  updateOrderStatus: (id, status) =>
    api.patch("/farmer/orders/" + id + "/status", { status }),
};

export default farmerService;