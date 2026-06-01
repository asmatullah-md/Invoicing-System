import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    invoiceID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Invoice',
      required: [true, 'Associated invoice reference is required'],
    },
    amountPaid: {
      type: Number,
      required: [true, 'Payment execution amount is required'],
      min: [0.01, 'Payment must be greater than 0'],
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'UPI', 'Bank Transfer', 'Card'],
      required: [true, 'Payment method is required'],
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    referenceNumber: {
      type: String, // Transaction ID / Cheque/ UPI reference text string
      trim: true,
    },
  },
  { timestamps: true }
);

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;