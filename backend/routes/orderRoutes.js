
const express = require("express");
const router = express.Router();

const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const validStatuses = [
  "Pending",
  "Processing",
  "Delivered",
  "Cancelled",
];

// ==========================================
// GENERATE ORDER ID
// ==========================================

const generateOrderId = async () => {
  const latestOrder = await Order.findOne({
    orderId: /^F2H\d+$/,
  }).sort({ createdAt: -1 });

  if (!latestOrder) {
    return "F2H1001";
  }

  const latestNumber = Number(
    latestOrder.orderId.replace("F2H", "")
  );

  return `F2H${latestNumber + 1}`;
};

// ==========================================
// FORMAT ORDER
// ==========================================

const formatOrder = (order) => {
  const data = order.toObject
    ? order.toObject()
    : order;

  return {
    ...data,
    id: data.orderId,
    total: data.totalAmount,
  };
};

// ==========================================
// CHECK WHETHER A FARMER OWNS AN ORDER ITEM
// ==========================================

const farmerOwnsOrder = async (order, farmerId) => {
  const productIds = [
    ...new Set(
      order.items.map((item) => String(item.productId))
    ),
  ];

  const farmerProducts = await Product.find({
    _id: { $in: productIds },
    farmerId,
  }).select("_id");

  return farmerProducts.length > 0;
};

// ==========================================
// PLACE ORDER
// POST /api/orders
// ==========================================

router.post(
  "/",
  protect,
  authorizeRoles("customer"),
  async (req, res) => {
    try {
      const { items, address, paymentMethod } = req.body;

      if (
        !Array.isArray(items) ||
        items.length === 0 ||
        !address ||
        !String(address).trim() ||
        !paymentMethod ||
        !String(paymentMethod).trim()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Items, address and payment method are required",
        });
      }

      // Validate product IDs and quantities.
      for (const item of items) {
        if (
          !item.productId ||
          !mongoose.Types.ObjectId.isValid(
            String(item.productId)
          ) ||
          !Number.isInteger(Number(item.quantity)) ||
          Number(item.quantity) <= 0
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid order item details",
          });
        }
      }

      // Fetch actual products and prices from MongoDB.
      const productIds = [
        ...new Set(
          items.map((item) => String(item.productId))
        ),
      ];

      const products = await Product.find({
        _id: { $in: productIds },
      });

      if (products.length !== productIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more products no longer exist",
        });
      }

      const productMap = new Map(
        products.map((product) => [
          String(product._id),
          product,
        ])
      );

      const orderItems = [];

      for (const item of items) {
        const product = productMap.get(
          String(item.productId)
        );

        const quantity = Number(item.quantity);
        const price = Number(product.price);

        if (!Number.isFinite(price) || price <= 0) {
          return res.status(400).json({
            success: false,
            message: `Invalid price for ${product.name}`,
          });
        }

        // Check stock when the product has a numeric stock value.
        if (
          Number.isFinite(Number(product.stock)) &&
          Number(product.stock) < quantity
        ) {
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for ${product.name}`,
          });
        }

        // Never use the frontend's price or product name.
        orderItems.push({
          productId: String(product._id),
          name: product.name,
          price,
          unit: product.unit || "",
          quantity,
        });
      }

      const totalAmount = orderItems.reduce(
        (total, item) =>
          total + item.price * item.quantity,
        0
      );

      const orderId = await generateOrderId();

      const newOrder = await Order.create({
        orderId,
        userId: req.user._id,
        customer: req.user.name,
        email: req.user.email,
        items: orderItems,
        address: String(address).trim(),
        paymentMethod: String(paymentMethod).trim(),
        totalAmount,
        status: "Pending",
      });

      return res.status(201).json({
        success: true,
        message: "Order placed successfully",
        order: formatOrder(newOrder),
      });
    } catch (error) {
      console.error("Place order error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to place order",
      });
    }
  }
);

// ==========================================
// GET ALL ORDERS
// GET /api/orders
// ==========================================

router.get(
  "/",
  protect,
  authorizeRoles("admin", "farmer"),
  async (req, res) => {
    try {
      let orders = await Order.find()
        .sort({ createdAt: -1 });

      // Farmers only receive orders containing their products.
      if (req.user.role === "farmer") {
        const farmerProducts = await Product.find({
          farmerId: req.user._id,
        }).select("_id");

        const farmerProductIds = new Set(
          farmerProducts.map((product) =>
            String(product._id)
          )
        );

        orders = orders.filter((order) =>
          order.items.some((item) =>
            farmerProductIds.has(String(item.productId))
          )
        );
      }

      return res.status(200).json({
        success: true,
        count: orders.length,
        orders: orders.map(formatOrder),
      });
    } catch (error) {
      console.error("Get all orders error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch orders",
      });
    }
  }
);

// ==========================================
// GET ONE ORDER
// GET /api/orders/:id
// ==========================================

router.get("/:id", protect, async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (req.user.role === "customer") {
      if (
        String(order.userId) !== String(req.user._id)
      ) {
        return res.status(403).json({
          success: false,
          message: "You cannot access this order",
        });
      }
    } else if (req.user.role === "farmer") {
      const ownsOrder = await farmerOwnsOrder(
        order,
        req.user._id
      );

      if (!ownsOrder) {
        return res.status(403).json({
          success: false,
          message: "You cannot access this order",
        });
      }
    } else if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You cannot access this order",
      });
    }

    return res.status(200).json({
      success: true,
      order: formatOrder(order),
    });
  } catch (error) {
    console.error("Get order error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order",
    });
  }
});

// ==========================================
// UPDATE ORDER STATUS
// PATCH /api/orders/:id/status
// ==========================================

router.patch(
  "/:id/status",
  protect,
  authorizeRoles("admin", "farmer"),
  async (req, res) => {
    try {
      const { status } = req.body;

      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status",
          allowedStatuses: validStatuses,
        });
      }

      const order = await Order.findOne({
        orderId: req.params.id,
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        });
      }

      // A farmer can only update an order containing their products.
      if (req.user.role === "farmer") {
        const ownsOrder = await farmerOwnsOrder(
          order,
          req.user._id
        );

        if (!ownsOrder) {
          return res.status(403).json({
            success: false,
            message: "You cannot update this order",
          });
        }
      }

      if (
        order.status === "Cancelled" ||
        order.status === "Delivered"
      ) {
        return res.status(400).json({
          success: false,
          message: "This order can no longer be updated",
        });
      }

      order.status = status;
      await order.save();

      return res.status(200).json({
        success: true,
        message: "Order status updated successfully",
        order: formatOrder(order),
      });
    } catch (error) {
      console.error("Update order status error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to update order status",
      });
    }
  }
);

// ==========================================
// CANCEL ORDER
// DELETE /api/orders/:id
// ==========================================

router.delete("/:id", protect, async (req, res) => {
  try {
    if (!["customer", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You cannot cancel this order",
      });
    }

    const order = await Order.findOne({
      orderId: req.params.id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (
      req.user.role === "customer" &&
      String(order.userId) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot cancel this order",
      });
    }

    if (
      order.status === "Delivered" ||
      order.status === "Cancelled"
    ) {
      return res.status(400).json({
        success: false,
        message: "This order cannot be cancelled",
      });
    }

    order.status = "Cancelled";
    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      order: formatOrder(order),
    });
  } catch (error) {
    console.error("Cancel order error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel order",
    });
  }
});

module.exports = router;
