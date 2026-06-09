import mongoose from "mongoose";

const inventoryLogSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
    },
    warehouseName: {
      type: String,
      required: true,
      trim: true,
      default: "Main Hub",
    },
    transactionType: {
      type: String,
      required: true,
      enum: ["Stock In", "Stock Out", "Adjustment"],
    },
    quantityChanged: {
      type: Number,
      required: true,
    },
    postMovementStock: {
      type: Number,
      required: [true, "Path `postMovementStock` is required."], 
    },
    reason: {
      type: String,
      required: true,
      enum: ["Supplier Purchase", "Customer Sale", "Damaged Goods", "Audit Correction", "Internal Use"],
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

const InventoryLog = mongoose.model("InventoryLog", inventoryLogSchema);
export default InventoryLog;