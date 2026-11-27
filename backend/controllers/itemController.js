import Item from "../models/itemModel.js";

// @desc    Add a new product item to the inventory catalog
// @route   POST /api/items
export const createItem = async (req, res) => {
  try {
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

    if (!sku) {
      return res.status(400).json({
        message: "Product SKU identifier is required.",
      });
    }

    const normalizedSku = sku.toUpperCase().trim();

    // Check duplicate SKU
    const skuExists = await Item.findBySku(normalizedSku);

    if (skuExists) {
      return res.status(400).json({
        message: "A catalog product with this SKU already exists",
      });
    }

    // Check duplicate barcode
    let normalizedBarcode = null;

    if (barcode) {
      normalizedBarcode = barcode.toUpperCase().trim();

      const barcodeExists = await Item.findByBarcode(normalizedBarcode);

      if (barcodeExists) {
        return res.status(400).json({
          message:
            "A product with this Barcode scanner identity already exists",
        });
      }
    }

    const itemData = {
      name: name?.trim(),
      sku: normalizedSku,
      barcode: normalizedBarcode,
      category: category?.trim(),
      price,
      hsnCode: hsnCode?.trim(),
      gstRate,
      stock,
      lowStockAlert,
    };

    const itemId = await Item.create(itemData);

    const item = await Item.findById(itemId);

    return res.status(201).json(item);
  } catch (error) {
    console.error("❌ Item creation error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// @desc    Get all catalog products
// @route   GET /api/items
export const getItems = async (req, res) => {
  try {
    const { search, category, lowStock } = req.query;

    let items = await Item.findAll();

    // Search by name, SKU, barcode or category
    if (search) {
      const searchText = search.toLowerCase();

      items = items.filter(
        (item) =>
          item.name?.toLowerCase().includes(searchText) ||
          item.sku?.toLowerCase().includes(searchText) ||
          item.barcode?.toLowerCase().includes(searchText) ||
          item.category?.toLowerCase().includes(searchText)
      );
    }

    // Filter by category
    if (category) {
      const categoryText = category.toLowerCase();

      items = items.filter((item) =>
        item.category?.toLowerCase().includes(categoryText)
      );
    }

    // Filter low-stock products
    if (lowStock === "true") {
      items = items.filter(
        (item) => item.stock <= item.lowStockAlert
      );
    }

    // Same behavior as MongoDB .sort({ name: 1 })
    items.sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    return res.status(200).json(items);
  } catch (error) {
    console.error("❌ Get items error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// @desc    Get individual item details by ID
// @route   GET /api/items/:id
export const getItemById = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        message: "Catalog Product not found",
      });
    }

    return res.status(200).json(item);
  } catch (error) {
    console.error("❌ Get item error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// @desc    Edit/Modify catalog specifications or update warehouse stock metrics
// @route   PUT /api/items/:id
export const updateItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        message: "Catalog product not found.",
      });
    }

    const updatedData = {
      name: req.body.name ?? item.name,
      sku: req.body.sku ?? item.sku,
      barcode: req.body.barcode ?? item.barcode,
      category: req.body.category ?? item.category,
      price: req.body.price ?? item.price,
      hsnCode: req.body.hsnCode ?? item.hsnCode,
      gstRate: req.body.gstRate ?? item.gstRate,
      stock: req.body.stock ?? item.stock,
      lowStockAlert:
        req.body.lowStockAlert ?? item.lowStockAlert,
    };

    // Normalize SKU
    if (updatedData.sku) {
      updatedData.sku = updatedData.sku.toUpperCase().trim();
    }

    // Normalize barcode
    if (updatedData.barcode) {
      updatedData.barcode =
        updatedData.barcode.toUpperCase().trim();
    } else {
      updatedData.barcode = null;
    }

    // Check if SKU is being changed
    if (updatedData.sku !== item.sku) {
      const skuExists = await Item.findBySku(updatedData.sku);

      if (skuExists && skuExists.id !== Number(req.params.id)) {
        return res.status(400).json({
          message: "A catalog product with this SKU already exists",
        });
      }
    }

    // Check if barcode is being changed
    if (
      updatedData.barcode &&
      updatedData.barcode !== item.barcode
    ) {
      const barcodeExists = await Item.findByBarcode(
        updatedData.barcode
      );

      if (
        barcodeExists &&
        barcodeExists.id !== Number(req.params.id)
      ) {
        return res.status(400).json({
          message:
            "A product with this Barcode scanner identity already exists",
        });
      }
    }

    await Item.update(req.params.id, updatedData);

    const updatedItem = await Item.findById(req.params.id);

    return res.status(200).json(updatedItem);
  } catch (error) {
    console.error("❌ Update item error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// @desc    Delete a catalog inventory entry
// @route   DELETE /api/items/:id
export const deleteItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        message: "Catalog product not found",
      });
    }

    await Item.delete(req.params.id);

    return res.status(200).json({
      message:
        "Product item cleanly wiped from database catalog.",
    });
  } catch (error) {
    console.error("❌ Delete item error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// @desc    Adjust stock levels
// Used by invoice/order processing
export const adjustStockLevels = async (itemsList, connection) => {
  for (const lineItem of itemsList) {
    const product = await Item.findById(lineItem.productId, connection);

    if (!product) {
      throw new Error(
        `Product with ID ${lineItem.productId} not found.`
      );
    }

    if (product.stock < lineItem.quantity) {
      throw new Error(
        `Inadequate stock for ${product.name}. Available: ${product.stock}, Requested: ${lineItem.quantity}`
      );
    }

    const newStock =
      product.stock - lineItem.quantity;

    await connection.query(
      "UPDATE items SET stock = ? WHERE id = ?",
      [newStock, lineItem.productId]
    );
  }

  return true;
};


// @desc    Test Endpoint: Adjust stock levels manually via Postman
// @route   POST /api/items/adjust-stock
export const testStockAdjustment = async (req, res) => {
  try {
    const { itemsList } = req.body;

    if (
      !itemsList ||
      !Array.isArray(itemsList) ||
      itemsList.length === 0
    ) {
      return res.status(400).json({
        message: "Please provide a valid itemsList array.",
      });
    }

    // First validate all products and stock
    for (const lineItem of itemsList) {
      const product = await Item.findById(lineItem.productId);

      if (!product) {
        return res.status(404).json({
          message: `Product with ID ${lineItem.productId} not found.`,
        });
      }

      if (product.stock < lineItem.quantity) {
        return res.status(400).json({
          message: `Inadequate stock for ${product.name}. Available: ${product.stock}, Requested: ${lineItem.quantity}`,
        });
      }
    }

    // Deduct stock
    const updatedProducts = [];

    for (const lineItem of itemsList) {
      const product = await Item.findById(lineItem.productId);

      const newStock =
        product.stock - lineItem.quantity;

      await Item.update(product.id, {
        name: product.name,
        sku: product.sku,
        barcode: product.barcode,
        category: product.category,
        price: product.price,
        hsnCode: product.hsnCode,
        gstRate: product.gstRate,
        stock: newStock,
        lowStockAlert: product.lowStockAlert,
      });

      updatedProducts.push({
        id: product.id,
        name: product.name,
        remainingStock: newStock,
      });
    }

    return res.status(200).json({
      message: "Stock levels adjusted successfully!",
      updatedProducts,
    });
  } catch (error) {
    console.error("❌ Stock adjustment error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};