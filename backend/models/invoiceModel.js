import mongoose from "mongoose";

const invoiceItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Item",
    required: true,
  },
  name: { type: String, required: true },
  hsnCode: { type: String, required: true },
  quantity: {
    type: Number,
    required: true,
    min: [1, "Quantity cannot be less than 1"],
  },
  price: { type: Number, required: true, min: [0, "Price cannot be negative"] },
  gstRate: { type: Number, required: true },
  taxableAmount: { type: Number, required: true },
  gstAmount: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
});

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    customer: {
      customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Customer",
        required: true,
      },
      name: { type: String, required: true },
      gstin: { type: String, required: true, uppercase: true },
      state: { type: String, required: true },
    },
    items: [invoiceItemSchema],
    summary: {
      totalTaxableAmount: { type: Number, required: true, default: 0 },
      totalCGST: { type: Number, required: true, default: 0 },
      totalSGST: { type: Number, required: true, default: 0 },
      totalIGST: { type: Number, required: true, default: 0 },
      totalGST: { type: Number, required: true, default: 0 },
      grandTotal: { type: Number, required: true, default: 0 },
    },
    status: {
      type: String,
      enum: ["Unpaid", "Partially Paid", "Paid", "Cancelled"],
      default: "Unpaid",
    },
    dueDate: { type: Date, required: true },
    qrCodeUrl: { type: String, trim: true },
    isRecurring: { type: Boolean, default: false },
    recurringConfig: {
      frequency: {
        type: String,
        enum: ["Monthly", "Quarterly", "Annually", "None"],
        default: "None",
      },
      nextGenerationDate: { type: Date },
      endByDate: { type: Date },
    },
  },
  { timestamps: true },
);

const Invoice = mongoose.model("Invoice", invoiceSchema);
export default Invoice;
