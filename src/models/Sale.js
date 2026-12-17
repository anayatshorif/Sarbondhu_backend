import mongoose from 'mongoose';

const saleSchema = new mongoose.Schema(
  {
    dealer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dealer',
      required: [true, 'Dealer is required']
    },
    fertilizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Fertilizer',
      required: [true, 'Fertilizer is required']
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.01, 'Quantity must be greater than zero']
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      min: [0, 'Unit price cannot be negative']
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
      min: [0, 'Total price cannot be negative']
    },
    invoiceNo: {
      type: String,
      trim: true,
      index: true
    },
    // Client-made id of one checkout; a resend with the same id returns the first invoice.
    requestId: {
      type: String,
      trim: true
    },
    buyerName: {
      type: String,
      trim: true,
      maxlength: [100, 'Buyer name cannot exceed 100 characters']
    },
    buyerPhone: {
      type: String,
      trim: true,
      maxlength: [20, 'Buyer phone cannot exceed 20 characters']
    },
    soldAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

saleSchema.index({ dealer: 1, soldAt: -1 });
saleSchema.index({ dealer: 1, requestId: 1 }, { sparse: true });
saleSchema.index({ fertilizer: 1, soldAt: -1 });

const Sale = mongoose.model('Sale', saleSchema);

export default Sale;
