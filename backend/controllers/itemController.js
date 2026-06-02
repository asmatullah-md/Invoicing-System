import Item from "../models/itemModel.js";
import mongoose from "mongoose";
// @desc    Add a new product item to the inventory catalog
// @route   POST /api/items
export const createItem = async (req, res) => {
  try {
    // 1. Safety Guard: Check if req.body exists at all
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        message:
          "Request body is empty. Ensure you are sending JSON data and Content-Type header is set.",
      });
    }

    const {
      name,
      sku,
      barcode,
      category,
      price,
      hsnCode,
      gstRate,
      stock,
      lowStockAlert,
    } = req.body;

    // 2. Safety Guard: Check if sku field is provided before using string methods
    if (!sku) {
      return res
        .status(400)
        .json({ message: "Product SKU identifier is required." });
    }
    const skuExists = await Item.findOne({ sku: sku.toUpperCase() });
    if (skuExists) {
      return res
        .status(400)
        .json({ message: "A catalog product with this SKU already exists" });
    }

    // 2. Prevent duplicate Barcode records (only check if barcode is explicitly provided)
    if (barcode) {
      const barcodeExists = await Item.findOne({
        barcode: barcode.toUpperCase(),
      });
      if (barcodeExists) {
        return res.status(400).json({
          message:
            "A product with this Barcode scanner identity already exists",
        });
      }
    }

    // Now it is perfectly safe to call .toUpperCase()
    const itemExists = await Item.findOne({ sku: sku.toUpperCase() });
    if (itemExists) {
      return res
        .status(400)
        .json({ message: "A catalog product with this sku already exists" });
    }

    const item = await Item.create({
      name,
      sku: sku.toUpperCase(),
      barcode: barcode ? barcode.toUpperCase() : undefined,
      category,
      price,
      hsnCode,
      gstRate,
      stock,
      lowStockAlert,
    });

    res.status(201).json(item); // 201 is the standard code for resource creation
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all catalog products with URL query parameter string matching
// @route   GET /api/items
export const getItems = async (req, res) => {
  try {
    const { search, category, lowStock } = req.query;
    let query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
        { barcode: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ];
    }

    if (category) {
      query.category = { $regex: category, $options: "i" };
    }

    if (lowStock === "true") {
      query.$expr = { $lte: ["$stock", "$lowStockAlert"] };
    }

    // ✅ FIXED: Replaced .toSorted() with Mongoose's high-performance native database .sort()
    const items = await Item.find(query).sort({ name: 1 });

    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get individual item details by ID
// @route   GET /api/items/:id
export const getItemById = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Catalog Product not found" });
    }
    res.status(200).json(item);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Edit/Modify catalog specifications or update warehouse stock metrics
// @route   PUT /api/items/:id
export const updateItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Catalog product not found." });
    }

    // If an update wants to modify the SKU, handle upper-casing safely
    if (req.body.sku) {
      req.body.sku = req.body.sku.toUpperCase();
    }
    if (req.body.barcode) {
      req.body.barcode = req.body.barcode.toUpperCase();
    }

    const updatedItem = await Item.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true },
    );

    res.status(200).json(updatedItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a catalog inventory entry cleanly
// @route   DELETE /api/items/:id
export const deleteItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Catalog product not found" });
    }
    await item.deleteOne();
    res
      .status(200)
      .json({ message: "Product item cleanly wiped from database catalog." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
//For production
export const adjustStockLevels = async (itemsList, session) => {
  for (const lineItem of itemsList) {
    const product = await Item.findById(lineItem.productId).session(session);

    if (!product) {
      throw new Error(`Product with ID ${lineItem.productId} not found.`);
    }

    if (product.stock < lineItem.quantity) {
      throw new Error(
        `Inadequate stock for ${product.name}. Available: ${product.stock}, Requested: ${lineItem.quantity}`,
      );
    }

    product.stock -= lineItem.quantity;
    await product.save({ session });
  }
  return true;
};

// @desc    Test Endpoint: Adjust stock levels manually via Postman
// @route   POST /api/items/adjust-stock
export const testStockAdjustment = async (req, res) => {
  try {
    const { itemsList } = req.body; // Expects an array: [{ productId: "...", quantity: 2 }]

    if (!itemsList || !Array.isArray(itemsList) || itemsList.length === 0) {
      return res
        .status(400)
        .json({ message: "Please provide a valid itemsList array." });
    }

    // Loop through each item to validate stock rules before making changes
    for (const lineItem of itemsList) {
      const product = await Item.findById(lineItem.productId);

      if (!product) {
        return res.status(404).json({
          message: `Product with ID ${lineItem.productId} not found.`,
        });
      }

      // Safety Guard: Check if enough stock exists
      if (product.stock < lineItem.quantity) {
        return res.status(400).json({
          message: `Inadequate stock for ${product.name}. Available: ${product.stock}, Requested: ${lineItem.quantity}`,
        });
      }
    }

    // If all products have enough stock, deduct the quantities safely
    const updatedProducts = [];
    for (const lineItem of itemsList) {
      const product = await Item.findById(lineItem.productId);
      product.stock -= lineItem.quantity;
      await product.save();
      updatedProducts.push({
        id: product._id,
        name: product.name,
        remainingStock: product.stock,
      });
    }

    res.status(200).json({
      message: "Stock levels adjusted successfully!",
      updatedProducts,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
