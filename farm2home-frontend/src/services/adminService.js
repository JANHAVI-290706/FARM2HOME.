import api from "./api";

const adminService = {
  getDashboard: () => api.get("/admin/dashboard"),

  getUsers: () => api.get("/admin/users"),
  updateUserStatus: (id, status) =>
    api.patch("/admin/users/" + id + "/status", { status }),

  getProducts: () => api.get("/admin/products"),
  deleteProduct: (id) => api.delete("/admin/products/" + id),

  getOrders: () => api.get("/admin/orders"),
  updateOrderStatus: (id, status) =>
    api.patch("/admin/orders/" + id + "/status", { status }),

  getProfile: () => api.get("/admin/profile"),
  updateProfile: (data) => api.put("/admin/profile", data),
};

export default adminService;
