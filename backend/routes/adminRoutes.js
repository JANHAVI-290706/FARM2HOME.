
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

router.use(protect, authorizeRoles("admin"));

const allowedStatuses = [
  "Pending",
  "Processing",
  "Delivered",
  "Cancelled",
];

const formatUser = (user) => ({
  ...user.toObject(),
  id: user._id.toString(),
  status:
    user.status === "blocked" ? "Blocked" : "Active",
});

const formatProduct = (product) => ({
  ...product.toObject(),
  id: product._id.toString(),
});

const formatOrder = (order) => ({
  ...order.toObject(),
  id: order.orderId,
  total: order.totalAmount,
  status: order.status,
});

// ==========================================
// ADMIN DASHBOARD
// ==========================================

router.get("/dashboard", async (req, res) => {
  try {
    const [
      totalUsers,
      totalCustomers,
      totalFarmers,
      totalProducts,
      totalOrders,
      deliveredOrders,
      pendingOrders,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "customer" }),
      User.countDocuments({ role: "farmer" }),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.find({ status: "Delivered" }).select("totalAmount"),
      Order.countDocuments({ status: "Pending" }),
    ]);

    const deliveredRevenue = deliveredOrders.reduce(
      (sum, order) => sum + Number(order.totalAmount || 0),
      0
    );

    res.json({
      success: true,
      admin: {
        name: req.user.name,
        email: req.user.email,
      },
      statistics: {
        totalUsers,
        totalCustomers,
        totalFarmers,
        totalProducts,
        totalOrders,
        pendingOrders,
        deliveredRevenue,
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load admin dashboard",
    });
  }
});

// ==========================================
// GET ALL USERS
// ==========================================

router.get("/users", async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: users.length,
      users: users.map(formatUser),
    });
  } catch (error) {
    console.error("Admin users error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
});

// ==========================================
// UPDATE USER STATUS
// ==========================================

router.patch("/users/:id/status", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const requestedStatus = String(req.body.status || "").toLowerCase();

    if (!["active", "blocked"].includes(requestedStatus)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Active or Blocked",
      });
    }

    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own account status",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { status: requestedStatus } },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      message: "User status updated successfully",
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Update user status error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update user status",
    });
  }
});

// ==========================================
// GET ALL PRODUCTS
// ==========================================

router.get("/products", async (req, res) => {
  try {
    const products = await Product.find()
      .populate("farmerId", "name email")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: products.length,
      products: products.map(formatProduct),
    });
  } catch (error) {
    console.error("Admin products error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
});

// ==========================================
// DELETE PRODUCT
// ==========================================

router.delete("/products/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.json({
      success: true,
      message: "Product deleted successfully",
      product: formatProduct(product),
    });
  } catch (error) {
    console.error("Admin delete product error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete product",
    });
  }
});

// ==========================================
// GET ALL ORDERS
// ==========================================

router.get("/orders", async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
      orders: orders.map(formatOrder),
    });
  } catch (error) {
    console.error("Admin orders error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
    });
  }
});

// ==========================================
// UPDATE ORDER STATUS
// ==========================================

router.patch("/orders/:id/status", async (req, res) => {
  try {
    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const order = await Order.findOneAndUpdate(
      { orderId: req.params.id },
      { $set: { status } },
      { new: true, runValidators: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.json({
      success: true,
      message: "Order status updated successfully",
      order: formatOrder(order),
    });
  } catch (error) {
    console.error("Admin update order error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
});

// ==========================================
// GET ADMIN PROFILE
// ==========================================

router.get("/profile", async (req, res) => {
  try {
    const admin = await User.findById(req.user._id)
      .select("-password");

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    res.json({
      success: true,
      profile: admin,
    });
  } catch (error) {
    console.error("Admin profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load admin profile",
    });
  }
});

// ==========================================
// UPDATE ADMIN PROFILE
// ==========================================

router.put("/profile", async (req, res) => {
  try {
    const updates = {};

    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();

      if (!name) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }

      updates.name = name;
    }

    if (req.body.phone !== undefined) {
      updates.phone = String(req.body.phone).trim();
    }

    const admin = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    res.json({
      success: true,
      message: "Admin profile updated successfully",
      profile: admin,
    });
  } catch (error) {
    console.error("Admin update profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update admin profile",
    });
  }
});

module.exports = router;
