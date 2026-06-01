import mongoose from "mongoose";

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trime: true,
    },
    sku: {
      type: String,
      required: true,
      unique: true,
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

const Item = mongoose.model("Item", itemSchema);
export default Item;
