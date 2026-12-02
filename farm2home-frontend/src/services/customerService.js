
import api from "./api";

const customerService = {
  getDashboard: () => api.get("/customer/dashboard"),

  getProfile: () => api.get("/customer/profile"),
  updateProfile: (data) => api.put("/customer/profile", data),

  getOrders: () => api.get("/customer/orders"),

  // Customer addresses
  getAddresses: () => api.get("/customer/addresses"),

  // Add a new address
  addAddress: (data) => api.post("/customer/addresses", data),

  // Update the default address (legacy frontend support)
  updateAddress: (data) => api.put("/customer/addresses", data),

  // Edit a specific saved address
  editAddress: (id, data) =>
    api.put("/customer/addresses/" + id, data),

  // Set an address as default
  setDefaultAddress: (id) =>
    api.patch("/customer/addresses/" + id + "/default", {}),

  // Delete a saved address
  deleteAddress: (id) =>
    api.delete("/customer/addresses/" + id),
};

export default customerService;
