import mongoose from 'mongoose';

// Line items sub-schema embedded directly inside parent document array
const invoiceItemSchema = new mongoose.Schema({
  itemID: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: [true, 'Item reference is required'],
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [1, 'Quantity must be at least 1'],
  },
  priceAtPurchase: {
    type: Number,
    required: [true, 'Price capture at point of sale is required'],
  },
});

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNo: {
      type: Number,
      required: [true, 'Invoice auto-number generation tracking required'],
      unique: true,
    },
    customerID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Target customer reference is required'],
    },
    invoiceDate: {
      type: Date,
      default: Date.now,
    },
    taxRate: {
      type: Number,
      required: [true, 'Base tax rate percentage required'],
      default: 0,
    },
    taxDetails: {
      cgst: { type: Number, default: 0 },
      sgst: { type: Number, default: 0 },
      igst: { type: Number, default: 0 },
    },
    totalAmount: {
      type: Number,
      required: [true, 'Computed total amount summary required'],
    },
    status: {
      type: String,
      enum: ['Paid', 'Partially Paid', 'Unpaid', 'Refunded'],
      default: 'Unpaid',
    },
    items: [invoiceItemSchema], // Embedded array array layout
  },
  { timestamps: true }
);

const Invoice = mongoose.model('Invoice', invoiceSchema);
export default Invoice;