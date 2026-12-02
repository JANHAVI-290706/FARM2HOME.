
const express = require("express");
const router = express.Router();

const mongoose = require("mongoose");
const User = require("../models/User");
const Order = require("../models/Order");

const { protect, authorizeRoles } = require("../middleware/authMiddleware");

router.use(protect, authorizeRoles("customer"));

// ==========================================
// HELPERS
// ==========================================

const formatCustomerOrder = (order) => {
  const data = order.toObject ? order.toObject() : order;

  return {
    ...data,
    id: data.orderId,
    products: (data.items || []).map((item) => item.name),
    total: Number(data.totalAmount || 0),
    date: data.createdAt
      ? new Date(data.createdAt).toLocaleDateString("en-IN")
      : "",
  };
};

const getCustomer = async (userId) => {
  return User.findById(userId);
};

const formatAddress = (address) => {
  const data = address.toObject
    ? address.toObject()
    : address;

  return {
    ...data,
    id: String(data._id),
    address: data.addressLine,
  };
};

const validateAddress = (data) => {
  const addressLine = String(
    data.addressLine || data.address || ""
  ).trim();

  const pincode = String(data.pincode || "").trim();

  if (!addressLine) {
    return "Address is required";
  }

  if (pincode && !/^\d{6}$/.test(pincode)) {
    return "Please enter a valid 6-digit pincode";
  }

  return null;
};

// ==========================================
// GET CUSTOMER DASHBOARD
// GET /api/customer/dashboard
// ==========================================

router.get("/dashboard", async (req, res) => {
  try {
    const customerOrders = await Order.find({
      userId: req.user._id,
    }).sort({ createdAt: -1 });

    const deliveredOrders = customerOrders.filter(
      (order) => order.status === "Delivered"
    );

    const pendingOrders = customerOrders.filter(
      (order) =>
        order.status === "Pending" ||
        order.status === "Processing"
    );

    const totalSpent = deliveredOrders.reduce(
      (total, order) =>
        total + Number(order.totalAmount || 0),
      0
    );

    return res.status(200).json({
      success: true,
      customer: {
        name: req.user.name,
        email: req.user.email,
      },
      statistics: {
        totalOrders: customerOrders.length,
        deliveredOrders: deliveredOrders.length,
        pendingOrders: pendingOrders.length,
        totalSpent,
      },
      recentOrders: customerOrders
        .slice(0, 3)
        .map(formatCustomerOrder),
    });
  } catch (error) {
    console.error("Customer dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load customer dashboard",
    });
  }
});

// ==========================================
// GET CUSTOMER PROFILE
// GET /api/customer/profile
// ==========================================

router.get("/profile", async (req, res) => {
  try {
    const customer = await User.findById(req.user._id)
      .select("-password");

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Customer profile fetched successfully",
      customer,
    });
  } catch (error) {
    console.error("Customer profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load customer profile",
    });
  }
});

// ==========================================
// UPDATE CUSTOMER PROFILE
// PUT /api/customer/profile
// ==========================================

router.put("/profile", async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({
          success: false,
          message: "Name cannot be empty",
        });
      }

      updates.name = String(name).trim();
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid email address",
        });
      }

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: req.user._id },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "This email address is already in use",
        });
      }

      updates.email = normalizedEmail;
    }

    if (phone !== undefined) {
      if (!String(phone).trim()) {
        return res.status(400).json({
          success: false,
          message: "Phone number cannot be empty",
        });
      }

      updates.phone = String(phone).trim();
    }

    const customer = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Customer profile updated successfully",
      customer,
    });
  } catch (error) {
    console.error("Update customer profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update customer profile",
    });
  }
});

// ==========================================
// GET CUSTOMER ORDERS
// GET /api/customer/orders
// ==========================================

router.get("/orders", async (req, res) => {
  try {
    const customerOrders = await Order.find({
      userId: req.user._id,
    }).sort({ createdAt: -1 });

    const formattedOrders = customerOrders.map(
      formatCustomerOrder
    );

    return res.status(200).json({
      success: true,
      count: formattedOrders.length,
      orders: formattedOrders,
    });
  } catch (error) {
    console.error("Get customer orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer orders",
    });
  }
});

// ==========================================
// GET CUSTOMER ADDRESSES
// GET /api/customer/addresses
// ==========================================

router.get("/addresses", async (req, res) => {
  try {
    const customer = await getCustomer(req.user._id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const addresses = customer.addresses.map(formatAddress);

    return res.status(200).json({
      success: true,
      count: addresses.length,
      addresses,
    });
  } catch (error) {
    console.error("Get customer addresses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer addresses",
    });
  }
});

// ==========================================
// ADD CUSTOMER ADDRESS
// POST /api/customer/addresses
// ==========================================

router.post("/addresses", async (req, res) => {
  try {
    const validationError = validateAddress(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const customer = await getCustomer(req.user._id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const isFirstAddress = customer.addresses.length === 0;
    const makeDefault =
      isFirstAddress || req.body.isDefault === true;

    if (makeDefault) {
      customer.addresses.forEach((item) => {
        item.isDefault = false;
      });
    }

    customer.addresses.push({
      label: String(req.body.label || "Home").trim(),
      fullName: String(req.body.fullName || "").trim(),
      phone: String(req.body.phone || "").trim(),
      addressLine: String(
        req.body.addressLine || req.body.address
      ).trim(),
      city: String(req.body.city || "").trim(),
      state: String(req.body.state || "").trim(),
      pincode: String(req.body.pincode || "").trim(),
      isDefault: makeDefault,
    });

    await customer.save();

    const addedAddress = customer.addresses[
      customer.addresses.length - 1
    ];

    return res.status(201).json({
      success: true,
      message: "Address added successfully",
      address: formatAddress(addedAddress),
      addresses: customer.addresses.map(formatAddress),
    });
  } catch (error) {
    console.error("Add customer address error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add address",
    });
  }
});

// ==========================================
// LEGACY ADDRESS UPDATE
// PUT /api/customer/addresses
// Updates the default address.
// ==========================================

router.put("/addresses", async (req, res) => {
  try {
    const validationError = validateAddress(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const customer = await getCustomer(req.user._id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    let defaultAddress = customer.addresses.find(
      (item) => item.isDefault
    );

    if (!defaultAddress && customer.addresses.length > 0) {
      defaultAddress = customer.addresses[0];
    }

    if (defaultAddress) {
      defaultAddress.addressLine = String(
        req.body.addressLine || req.body.address
      ).trim();

      defaultAddress.pincode = String(
        req.body.pincode || ""
      ).trim();
    } else {
      customer.addresses.push({
        label: "Home",
        addressLine: String(
          req.body.addressLine || req.body.address
        ).trim(),
        pincode: String(req.body.pincode || "").trim(),
        isDefault: true,
      });
    }

    customer.addresses.forEach((item) => {
      item.isDefault =
        defaultAddress
          ? String(item._id) === String(defaultAddress._id)
          : true;
    });

    await customer.save();

    return res.status(200).json({
      success: true,
      message: "Default address updated successfully",
      addresses: customer.addresses.map(formatAddress),
    });
  } catch (error) {
    console.error("Update customer address error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update customer address",
    });
  }
});

// ==========================================
// UPDATE ONE ADDRESS
// PUT /api/customer/addresses/:id
// ==========================================

router.put("/addresses/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID",
      });
    }

    const customer = await getCustomer(req.user._id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const address = customer.addresses.id(req.params.id);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    const merged = {
      addressLine:
        req.body.addressLine ??
        req.body.address ??
        address.addressLine,
      pincode: req.body.pincode ?? address.pincode,
    };

    const validationError = validateAddress(merged);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    address.label = String(
      req.body.label ?? address.label
    ).trim();

    address.fullName = String(
      req.body.fullName ?? address.fullName
    ).trim();

    address.phone = String(
      req.body.phone ?? address.phone
    ).trim();

    address.addressLine = String(
      merged.addressLine
    ).trim();

    address.city = String(
      req.body.city ?? address.city
    ).trim();

    address.state = String(
      req.body.state ?? address.state
    ).trim();

    address.pincode = String(
      merged.pincode || ""
    ).trim();

    if (req.body.isDefault === true) {
      customer.addresses.forEach((item) => {
        item.isDefault = String(item._id) === String(address._id);
      });
    }

    await customer.save();

    return res.status(200).json({
      success: true,
      message: "Address updated successfully",
      address: formatAddress(address),
      addresses: customer.addresses.map(formatAddress),
    });
  } catch (error) {
    console.error("Update address error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update address",
    });
  }
});

// ==========================================
// SET DEFAULT ADDRESS
// PATCH /api/customer/addresses/:id/default
// ==========================================

router.patch("/addresses/:id/default", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID",
      });
    }

    const customer = await getCustomer(req.user._id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const selectedAddress = customer.addresses.id(
      req.params.id
    );

    if (!selectedAddress) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    customer.addresses.forEach((item) => {
      item.isDefault =
        String(item._id) === String(selectedAddress._id);
    });

    await customer.save();

    return res.status(200).json({
      success: true,
      message: "Default address selected successfully",
      addresses: customer.addresses.map(formatAddress),
    });
  } catch (error) {
    console.error("Set default address error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to set default address",
    });
  }
});

// ==========================================
// DELETE CUSTOMER ADDRESS
// DELETE /api/customer/addresses/:id
// ==========================================

router.delete("/addresses/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID",
      });
    }

    const customer = await getCustomer(req.user._id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const address = customer.addresses.id(req.params.id);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Address not found",
      });
    }

    const wasDefault = address.isDefault;

    customer.addresses.pull({
      _id: req.params.id,
    });

    if (
      wasDefault &&
      customer.addresses.length > 0
    ) {
      customer.addresses[0].isDefault = true;
    }

    await customer.save();

    return res.status(200).json({
      success: true,
      message: "Address deleted successfully",
      addresses: customer.addresses.map(formatAddress),
    });
  } catch (error) {
    console.error("Delete customer address error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete address",
    });
  }
});

module.exports = router;
