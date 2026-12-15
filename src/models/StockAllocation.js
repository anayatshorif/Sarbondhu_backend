import mongoose from 'mongoose';

const stockAllocationSchema = new mongoose.Schema(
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
    allocatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    note: {
      type: String,
      trim: true,
      maxlength: [300, 'Note cannot exceed 300 characters']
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

stockAllocationSchema.index({ dealer: 1, fertilizer: 1, createdAt: -1 });

const StockAllocation = mongoose.model('StockAllocation', stockAllocationSchema);

export default StockAllocation;
