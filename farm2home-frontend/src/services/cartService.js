import api from "./api";

const cartService = {
  getCart: () => api.get("/cart"),

  add: (product) => api.post("/cart/add", product),

  update: (id, quantity) =>
    api.put("/cart/update/" + id, { quantity }),

  remove: (id) => api.delete("/cart/remove/" + id),

  clear: () => api.delete("/cart/clear"),
};

export default cartService;