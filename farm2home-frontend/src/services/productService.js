import api from "./api";

const productService = {
getAll: function () {
return api.get("/products");
},

getById: function (id) {
return api.get("/products/" + id);
},

create: function (product) {
return api.post("/products", product);
},

update: function (id, product) {
return api.put("/products/" + id, product);
},

remove: function (id) {
return api.delete("/products/" + id);
},
};

export default productService;