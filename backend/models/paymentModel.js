import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      required: true,
    },
    amountPaid: {
      type: Number,
      required: [true, "Payment collection amount is required"],
      min: [1, "Payment amount must be greater than zero"],
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: ["Cash", "NEFT", "RTGS", "IMPS", "UPI", "Cheque", "Razorpay"],
    },
    transactionReference: {
      type: String,
      trim: true,
      required: function () {
        return this.paymentMethod !== "Cash"; // Reference metadata ids are required for electronic transfers
      },
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["Captured", "Refunded"],
      default: "Captured",
    },
    collectedBy: {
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

const Payment = mongoose.model("Payment", paymentSchema);
export default Payment;