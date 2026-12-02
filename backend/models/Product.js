
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    category: {
      type: String,
      required: true,
    },
    unit: {
      type: String,
      default: "kg",
    },
    image: {
      type: String,
      default: "",
    },
    description: {
      type: String,
      default: "",
    },
    farmer: {
      type: String,
      default: "FARM2HOME Farmer",
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    badge: {
      type: String,
      default: "",
    },
stock: {
  type: Number,
  default: 100,
  min: 0,
},
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Product", productSchema);
