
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

router.use(protect, authorizeRoles("farmer"));

const validStatuses = [
  "Pending",
  "Processing",
  "Delivered",
  "Cancelled",
];

// Convert MongoDB farmer profile to the frontend field names.
const formatProfile = (farmer) => ({
  id: farmer._id.toString(),
  name: farmer.farmName || farmer.name || "",
  owner: farmer.owner || "",
  email: farmer.email || "",
  phone: farmer.phone || "",
  address: farmer.farmAddress || "",
});

// Return only orders containing products owned by this farmer.
const getFarmerOrders = async (farmerId) => {
  const products = await Product.find({ farmerId }).select("_id");
  const productIds = products.map((p) => p._id.toString());

  if (!productIds.length) return [];

  const orders = await Order.find({
    "items.productId": { $in: productIds },
  }).sort({ createdAt: -1 });

  return orders.map((order) => {
    const farmerItems = order.items.filter((item) =>
      productIds.includes(String(item.productId))
    );

    const total = farmerItems.reduce(
      (sum, item) =>
        sum + Number(item.price || 0) * Number(item.quantity || 0),
      0
    );

    return {
      id: order.orderId,
      orderId: order.orderId,
      customer: order.customer,
      email: order.email,
      product: farmerItems.map((item) => item.name).join(", "),
      products: farmerItems,
      quantity: farmerItems.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
      ),
      total,
      status: order.status,
      date: order.createdAt,
      address: order.address,
      paymentMethod: order.paymentMethod,
    };
  });
};

// ==========================================
// FARMER DASHBOARD
// ==========================================

router.get("/dashboard", async (req, res) => {
  try {
    const farmerId = req.user._id;

    const [farmer, totalProducts, orders, products] = await Promise.all([
      User.findById(farmerId).select("-password"),
      Product.countDocuments({ farmerId }),
      getFarmerOrders(farmerId),
      Product.find({ farmerId }).select("stock"),
    ]);

    if (!farmer) {
      return res.status(404).json({
        success: false,
        message: "Farmer not found",
      });
    }

    const deliveredOrders = orders.filter(
      (order) => order.status === "Delivered"
    );

    const totalRevenue = deliveredOrders.reduce(
      (sum, order) => sum + order.total,
      0
    );

    const totalStock = products.reduce(
      (sum, product) => sum + Number(product.stock || 0),
      0
    );

    res.json({
      success: true,
      farmer: formatProfile(farmer),
      statistics: {
        totalProducts,
        totalOrders: orders.length,
        pendingOrders: orders.filter(
          (order) => order.status === "Pending"
        ).length,
        totalRevenue,
        totalStock,
      },
    });
  } catch (error) {
    console.error("Farmer dashboard error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load farmer dashboard",
    });
  }
});

// ==========================================
// GET FARMER PROFILE
// ==========================================

router.get("/profile", async (req, res) => {
  try {
    const farmer = await User.findById(req.user._id).select("-password");

    if (!farmer) {
      return res.status(404).json({
        success: false,
        message: "Farmer not found",
      });
    }

    res.json({
      success: true,
      profile: formatProfile(farmer),
    });
  } catch (error) {
    console.error("Get farmer profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load farmer profile",
    });
  }
});

// ==========================================
// UPDATE FARMER PROFILE
// ==========================================

router.put("/profile", async (req, res) => {
  try {
    const updates = {};

    if (req.body.name !== undefined) {
      const farmName = String(req.body.name).trim();

      if (!farmName) {
        return res.status(400).json({
          success: false,
          message: "Farm name cannot be empty",
        });
      }

      updates.farmName = farmName;
    }

    if (req.body.owner !== undefined) {
      updates.owner = String(req.body.owner).trim();
    }

    if (req.body.phone !== undefined) {
      updates.phone = String(req.body.phone).trim();
    }

    if (req.body.address !== undefined) {
      updates.farmAddress = String(req.body.address).trim();
    }

    if (req.body.email !== undefined) {
      const email = String(req.body.email).trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email address",
        });
      }

      const existingUser = await User.findOne({
        email,
        _id: { $ne: req.user._id },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "This email is already registered",
        });
      }

      updates.email = email;
    }

    const farmer = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    if (!farmer) {
      return res.status(404).json({
        success: false,
        message: "Farmer not found",
      });
    }

    // Keep the farmer name displayed on their products in sync.
    if (updates.farmName !== undefined) {
      await Product.updateMany(
        { farmerId: farmer._id },
        { $set: { farmer: farmer.farmName } }
      );
    }

    res.json({
      success: true,
      message: "Profile updated successfully",
      profile: formatProfile(farmer),
    });
  } catch (error) {
    console.error("Update farmer profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update farmer profile",
    });
  }
});

// ==========================================
// GET FARMER PRODUCTS
// ==========================================

router.get("/products", async (req, res) => {
  try {
    const products = await Product.find({
      farmerId: req.user._id,
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: products.length,
      products: products.map((product) => ({
        ...product.toObject(),
        id: product._id.toString(),
      })),
    });
  } catch (error) {
    console.error("Get farmer products error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch farmer products",
    });
  }
});

// ==========================================
// ADD PRODUCT
// ==========================================

router.post("/products", async (req, res) => {
  try {
    const {
      name,
      category,
      price,
      stock,
      unit,
      description,
      image,
    } = req.body;

    if (
      !name?.trim() ||
      !category?.trim() ||
      price === undefined ||
      stock === undefined ||
      !unit?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, category, price, stock and unit are required",
      });
    }

    const numericPrice = Number(price);
    const numericStock = Number(stock);

    if (
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      !Number.isInteger(numericStock) ||
      numericStock < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price or stock",
      });
    }

    const farmer = await User.findById(req.user._id);

    const product = await Product.create({
      name: String(name).trim(),
      category: String(category).trim(),
      price: numericPrice,
      stock: numericStock,
      unit: String(unit).trim(),
      description: description || "",
      image: image || "",
      farmer: farmer.farmName || farmer.name,
      farmerId: farmer._id,
    });

    res.status(201).json({
      success: true,
      message: "Product added successfully",
      product: {
        ...product.toObject(),
        id: product._id.toString(),
      },
    });
  } catch (error) {
    console.error("Add farmer product error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to add product",
    });
  }
});

// ==========================================
// UPDATE PRODUCT
// ==========================================

router.put("/products/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const {
      name,
      category,
      price,
      stock,
      unit,
      description,
      image,
    } = req.body;

    if (
      !name?.trim() ||
      !category?.trim() ||
      price === undefined ||
      stock === undefined ||
      !unit?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Required product fields are missing",
      });
    }

    const numericPrice = Number(price);
    const numericStock = Number(stock);

    if (
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0 ||
      !Number.isInteger(numericStock) ||
      numericStock < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price or stock",
      });
    }

    const updates = {
      name: String(name).trim(),
      category: String(category).trim(),
      price: numericPrice,
      stock: numericStock,
      unit: String(unit).trim(),
      description: description || "",
    };

    if (image !== undefined) {
      updates.image = image;
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: req.params.id,
        farmerId: req.user._id,
      },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or not owned by you",
      });
    }

    res.json({
      success: true,
      message: "Product updated successfully",
      product: {
        ...product.toObject(),
        id: product._id.toString(),
      },
    });
  } catch (error) {
    console.error("Update farmer product error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update product",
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

    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      farmerId: req.user._id,
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or not owned by you",
      });
    }

    res.json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Delete farmer product error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete product",
    });
  }
});

// ==========================================
// GET FARMER ORDERS
// ==========================================

router.get("/orders", async (req, res) => {
  try {
    const orders = await getFarmerOrders(req.user._id);

    res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get farmer orders error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch farmer orders",
    });
  }
});

// ==========================================
// UPDATE FARMER ORDER STATUS
// ==========================================

router.patch("/orders/:id/status", async (req, res) => {
  try {
    const { status } = req.body;

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const farmerProducts = await Product.find({
      farmerId: req.user._id,
    }).select("_id");

    const productIds = farmerProducts.map((p) =>
      p._id.toString()
    );

    if (!productIds.length) {
      return res.status(404).json({
        success: false,
        message: "You do not have any products in this order",
      });
    }

    const order = await Order.findOne({
      orderId: req.params.id,
      "items.productId": { $in: productIds },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found for your products",
      });
    }

    if (["Delivered", "Cancelled"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: "This order can no longer be updated",
      });
    }

    order.status = status;
    await order.save();

    res.json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Update farmer order error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update order status",
    });
  }
});

module.exports = router;
