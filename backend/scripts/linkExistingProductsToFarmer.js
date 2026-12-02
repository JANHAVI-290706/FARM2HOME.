
require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("../models/Product");
const User = require("../models/User");

async function migrateProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    const farmer = await User.findById("6b0fe1d2e2477b80a9da755c");

    if (!farmer || farmer.role !== "farmer") {
      throw new Error("The specified farmer account was not found.");
    }

    const farmName = "Green Valley Farm";

    // Show existing product ownership before making changes.
    const existingNames = await Product.distinct("farmer");
    console.log("Existing farmer names:", existingNames);

    // Link only unassigned Green Valley Farm products.
    const result = await Product.updateMany(
      {
        farmer: farmName,
        $or: [
          { farmerId: null },
          { farmerId: { $exists: false } },
        ],
      },
      {
        $set: { farmerId: farmer._id },
      }
    );

    // Set the farmer's farm name for profile consistency.
    await User.updateOne(
      { _id: farmer._id },
      { $set: { farmName } }
    );

    console.log("Migration completed.");
    console.log("Products linked:", result.modifiedCount);

    const linkedProducts = await Product.find({
      farmerId: farmer._id,
    }).select("name farmer farmerId");

    console.log("Products now linked to this farmer:");
    console.table(
      linkedProducts.map((product) => ({
        name: product.name,
        farmer: product.farmer,
        farmerId: product.farmerId.toString(),
      }))
    );
  } catch (error) {
    console.error("Migration failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

migrateProducts();
