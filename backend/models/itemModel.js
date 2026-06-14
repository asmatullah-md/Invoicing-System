import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    sku: {
      type: String,
      required: true,
      unique: [true, "Unique SKU identifier is required"],
      trim: true,
      uppercase: true,
    },
    barcode: { type: String, unique: true, sparse: true, trim: true },
    category: {
      type: String,
      required: [true, "Product category is required"],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Base price is required"],
      min: [0, "Price cannot be negative"],
    },
    hsnCode: {
      type: String,
      required: [true, "HSN/SAC code is required"],
      trim: true,
    },
    gstRate: {
      type: Number,
      required: [true, "GST percentage slab is required"],
      default: 18,
    },
    stock: {
      type: Number,
      required: [true, "Stock level tracking is required"],
      default: 0,
    },
    lowStockAlert: {
      type: Number,
      default: 5, // Automatically trigger flag under this limit
    },
  },
  { timestamps: true },
);
itemSchema.index({
  name: "text",
  sku: "text",
  barcode: "text",
  category: "text",
}); //beneficial for filtered search

const Item = mongoose.model("Item", itemSchema);
export default Item;
