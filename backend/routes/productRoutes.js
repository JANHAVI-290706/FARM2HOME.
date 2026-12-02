
const express = require("express");
const router = express.Router();
const Product = require("../models/Product");

// Initial FARM2HOME products
const initialProducts = [
  {
    name: "Fresh Tomatoes",
    category: "Vegetables",
    price: 40,
    unit: "kg",
    farmer: "Green Valley Farm",
    rating: 4.8,
    image: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=600&q=80",
    badge: "Fresh Pick",
    description: "Fresh, juicy tomatoes sourced directly from local farms. Perfect for curries, salads and everyday cooking.",
  },
  {
    name: "Organic Carrots",
    category: "Vegetables",
    price: 60,
    unit: "kg",
    farmer: "Sunrise Organics",
    rating: 4.7,
    image: "https://images.unsplash.com/photo-1445282768818-728615cc910a?auto=format&fit=crop&w=600&q=80",
    badge: "Organic",
    description: "Naturally grown carrots with a sweet flavour and crunchy texture. A healthy addition to your daily meals.",
  },
  {
    name: "Fresh Spinach",
    category: "Vegetables",
    price: 25,
    unit: "bunch",
    farmer: "Green Valley Farm",
    rating: 4.6,
    image: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=600&q=80",
    badge: "Fresh Pick",
    description: "Fresh green spinach, carefully harvested and packed to bring farm freshness to your kitchen.",
  },
  {
    name: "Sweet Red Apples",
    category: "Fruits",
    price: 160,
    unit: "kg",
    farmer: "Hilltop Orchards",
    rating: 4.9,
    image: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=600&q=80",
    badge: "Popular",
    description: "Crisp and naturally sweet red apples, selected for their freshness and quality.",
  },
  {
    name: "Fresh Bananas",
    category: "Fruits",
    price: 50,
    unit: "dozen",
    farmer: "Sunrise Organics",
    rating: 4.5,
    image: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=600&q=80",
    badge: "",
    description: "Fresh and naturally sweet bananas, perfect for breakfast, snacks and smoothies.",
  },
  {
    name: "Sweet Strawberries",
    category: "Fruits",
    price: 180,
    unit: "box",
    farmer: "Berry Fields Farm",
    rating: 4.8,
    image: "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=600&q=80",
    badge: "Seasonal",
    description: "Delicious seasonal strawberries with a naturally sweet taste, sourced from local growers.",
  },
  {
    name: "Farm Fresh Milk",
    category: "Dairy",
    price: 35,
    unit: "litre",
    farmer: "Happy Cow Dairy",
    rating: 4.7,
    image: "https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=600&q=80",
    badge: "Fresh Daily",
    description: "Fresh farm milk supplied by Happy Cow Dairy, bringing everyday dairy goodness to your home.",
  },
  {
    name: "Farm Fresh Eggs",
    category: "Dairy",
    price: 90,
    unit: "dozen",
    farmer: "Meadow Farm",
    rating: 4.6,
    image: "https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=600&q=80",
    badge: "",
    description: "Farm-fresh eggs from Meadow Farm, a versatile choice for your everyday meals.",
  },
];

// Keep the existing frontend-compatible product response
const formatProduct = (product) => {
  const data = product.toObject ? product.toObject() : product;

  return {
    ...data,
    id: data._id.toString(),
  };
};

// Insert demo products only when the collection is empty
const seedProducts = async () => {
  const count = await Product.countDocuments();

  if (count === 0) {
    await Product.insertMany(initialProducts);
    console.log("Initial FARM2HOME products added to MongoDB");
  }
};

// GET all products with search and category filtering
router.get("/", async (req, res) => {
  try {
    await seedProducts();

    const { category, search } = req.query;
    const filter = {};

    if (category) {
      filter.category = {
        $regex: `^${category}$`,
        $options: "i",
      };
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
        { farmer: { $regex: search, $options: "i" } },
      ];
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });

    const formattedProducts = products.map(formatProduct);

    res.status(200).json({
      success: true,
      count: formattedProducts.length,
      products: formattedProducts,
    });
  } catch (error) {
    console.error("Get products error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch products",
    });
  }
});

// GET one product
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      product: formatProduct(product),
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Invalid product ID",
    });
  }
});

// POST a new product
router.post("/", async (req, res) => {
  try {
    const {
      name,
      category,
      price,
      unit,
      farmer,
      rating,
      image,
      badge,
      description,
      stock,
    } = req.body;

    if (!name || !category || price === undefined || !unit || !farmer) {
      return res.status(400).json({
        success: false,
        message: "Name, category, price, unit and farmer are required",
      });
    }

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a number greater than zero",
      });
    }

    const newProduct = await Product.create({
      name: String(name).trim(),
      category: String(category).trim(),
      price: numericPrice,
      unit: String(unit).trim(),
      farmer: String(farmer).trim(),
      rating: rating === undefined ? 0 : Number(rating),
      image: image || "",
      badge: badge || "",
      description: description || "",
      stock: stock === undefined ? 0 : Number(stock),
    });

    res.status(201).json({
      success: true,
      message: "Product added successfully",
      product: formatProduct(newProduct),
    });
  } catch (error) {
    console.error("Add product error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to add product",
    });
  }
});

// PUT update a product
router.put("/:id", async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "category",
      "price",
      "unit",
      "farmer",
      "rating",
      "image",
      "badge",
      "description",
      "stock",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.price !== undefined) {
      updates.price = Number(updates.price);

      if (!Number.isFinite(updates.price) || updates.price <= 0) {
        return res.status(400).json({
          success: false,
          message: "Price must be a number greater than zero",
        });
      }
    }

    if (updates.stock !== undefined) {
      updates.stock = Number(updates.stock);

      if (!Number.isFinite(updates.stock) || updates.stock < 0) {
        return res.status(400).json({
          success: false,
          message: "Stock must be a valid non-negative number",
        });
      }
    }

    if (updates.rating !== undefined) {
      updates.rating = Number(updates.rating);

      if (!Number.isFinite(updates.rating) || updates.rating < 0 || updates.rating > 5) {
        return res.status(400).json({
          success: false,
          message: "Rating must be between 0 and 5",
        });
      }
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product: formatProduct(updatedProduct),
    });
  } catch (error) {
    console.error("Update product error:", error);

    res.status(400).json({
      success: false,
      message: "Failed to update product. Check the product ID and values.",
    });
  }
});

// DELETE a product
router.delete("/:id", async (req, res) => {
  try {
    const deletedProduct = await Product.findByIdAndDelete(req.params.id);

    if (!deletedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      product: formatProduct(deletedProduct),
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Invalid product ID",
    });
  }
});

module.exports = router;
