import api from "./api";

const orderService = {
  create: (order) => api.post("/orders", order),
  getAll: () => api.get("/orders"),
  getById: (id) => api.get("/orders/" + id),
  updateStatus: (id, status) =>
    api.patch("/orders/" + id + "/status", { status }),
  cancel: (id) => api.delete("/orders/" + id),
};

export default orderService;