import mongoose from 'mongoose';

const stockMovementSchema = new mongoose.Schema(
  {
    scope: {
      type: String,
      enum: {
        values: ['central', 'dealer'],
        message: 'Scope must be central or dealer'
      },
      required: true,
      index: true
    },
    dealer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dealer',
      default: null
    },
    fertilizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Fertilizer',
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: {
        values: ['central_add', 'central_adjust', 'allocation', 'sale', 'dealer_adjust'],
        message: 'Invalid stock movement type'
      },
      required: true
    },
    quantityChange: {
      type: Number,
      required: true,
      validate: {
        validator(value) {
          return value !== 0;
        },
        message: 'Quantity change cannot be zero'
      }
    },
    previousQuantity: {
      type: Number,
      required: true,
      min: [0, 'Previous quantity cannot be negative']
    },
    newQuantity: {
      type: Number,
      required: true,
      min: [0, 'New quantity cannot be negative']
    },
    referenceType: {
      type: String,
      enum: {
        values: ['stock_allocation', 'sale', 'manual'],
        message: 'Invalid reference type'
      },
      default: 'manual'
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    performedBy: {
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

stockMovementSchema.index({ scope: 1, fertilizer: 1, createdAt: -1 });
stockMovementSchema.index({ dealer: 1, createdAt: -1 });

const StockMovement = mongoose.model('StockMovement', stockMovementSchema);

export default StockMovement;
