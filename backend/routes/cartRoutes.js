
const express = require("express");
const router = express.Router();

const Cart = require("../models/Cart");
const Product = require("../models/Product");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// ==========================================
// CART AUTHENTICATION
// ==========================================

router.use(protect, authorizeRoles("customer"));

// ==========================================
// GET OR CREATE CUSTOMER CART
// ==========================================

const getCart = async (userId) => {
  let cart = await Cart.findOne({ userId });

  if (!cart) {
    cart = await Cart.create({
      userId,
      items: [],
    });
  }

  return cart;
};

// ==========================================
// CALCULATE CART TOTALS
// ==========================================

const calculateTotals = (items) => {
  const totalItems = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const totalAmount = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return { totalItems, totalAmount };
};

// ==========================================
// GET CUSTOMER CART
// GET /api/cart
// ==========================================

router.get("/", async (req, res) => {
  try {
    const cart = await getCart(req.user._id);

    const { totalItems, totalAmount } =
      calculateTotals(cart.items);

    res.status(200).json({
      success: true,
      message: "Cart fetched successfully",
      cart: cart.items,
      totalItems,
      totalAmount,
    });
  } catch (error) {
    console.error("Get cart error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch cart",
    });
  }
});

// ==========================================
// ADD PRODUCT TO CART
// POST /api/cart/add
// ==========================================

router.post("/add", async (req, res) => {
  try {
    const {
      productId,
      quantity = 1,
    } = req.body;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }

    const numericQuantity = Number(quantity);

    if (
      !Number.isInteger(numericQuantity) ||
      numericQuantity < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive integer",
      });
    }

    // Fetch product details from MongoDB.
    // Do not trust prices or product details sent by frontend.
    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    if (product.stock < numericQuantity) {
      return res.status(400).json({
        success: false,
        message: "Insufficient product stock",
      });
    }

    const cart = await getCart(req.user._id);

    const existingItem = cart.items.find(
      (item) => item.productId === product._id.toString()
    );

    const newQuantity = existingItem
      ? existingItem.quantity + numericQuantity
      : numericQuantity;

    if (newQuantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: "Requested quantity exceeds available stock",
      });
    }

    if (existingItem) {
      existingItem.quantity = newQuantity;
    } else {
      cart.items.push({
        productId: product._id.toString(),
        name: product.name,
        price: product.price,
        unit: product.unit,
        quantity: numericQuantity,
        image: product.image || "",
        category: product.category || "",
        farmer: product.farmer || "",
      });
    }

    await cart.save();

    const { totalItems, totalAmount } =
      calculateTotals(cart.items);

    res.status(201).json({
      success: true,
      message: "Product added to cart successfully",
      cart: cart.items,
      totalItems,
      totalAmount,
    });
  } catch (error) {
    console.error("Add to cart error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to add product to cart",
    });
  }
});

// ==========================================
// UPDATE CART QUANTITY
// PUT /api/cart/update/:id
// ==========================================

router.put("/update/:id", async (req, res) => {
  try {
    const numericQuantity = Number(req.body.quantity);

    if (
      !Number.isInteger(numericQuantity) ||
      numericQuantity < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive integer",
      });
    }

    const cart = await getCart(req.user._id);

    const item = cart.items.find(
      (product) => product.productId === req.params.id
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    const product = await Product.findById(req.params.id);

    if (!product || numericQuantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: "Requested quantity exceeds available stock",
      });
    }

    item.quantity = numericQuantity;

    await cart.save();

    const { totalItems, totalAmount } =
      calculateTotals(cart.items);

    res.status(200).json({
      success: true,
      message: "Cart quantity updated successfully",
      cart: cart.items,
      totalItems,
      totalAmount,
    });
  } catch (error) {
    console.error("Update cart error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update cart quantity",
    });
  }
});

// ==========================================
// REMOVE CART ITEM
// DELETE /api/cart/remove/:id
// ==========================================

router.delete("/remove/:id", async (req, res) => {
  try {
    const cart = await getCart(req.user._id);

    const itemExists = cart.items.some(
      (product) => product.productId === req.params.id
    );

    if (!itemExists) {
      return res.status(404).json({
        success: false,
        message: "Cart item not found",
      });
    }

    cart.items = cart.items.filter(
      (product) => product.productId !== req.params.id
    );

    await cart.save();

    const { totalItems, totalAmount } =
      calculateTotals(cart.items);

    res.status(200).json({
      success: true,
      message: "Product removed from cart successfully",
      cart: cart.items,
      totalItems,
      totalAmount,
    });
  } catch (error) {
    console.error("Remove cart item error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to remove cart item",
    });
  }
});

// ==========================================
// CLEAR CUSTOMER CART
// DELETE /api/cart/clear
// ==========================================

router.delete("/clear", async (req, res) => {
  try {
    const cart = await getCart(req.user._id);

    cart.items = [];

    await cart.save();

    res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      cart: [],
      totalItems: 0,
      totalAmount: 0,
    });
  } catch (error) {
    console.error("Clear cart error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to clear cart",
    });
  }
});

module.exports = router;
