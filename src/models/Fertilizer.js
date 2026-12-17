import mongoose from 'mongoose';
import mediaSchema from './shared/media.schema.js';

const fertilizerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Fertilizer name is required'],
      trim: true,
      maxlength: [150, 'Fertilizer name cannot exceed 150 characters'],
      index: true
    },
    brand: {
      type: String,
      trim: true,
      maxlength: [150, 'Brand cannot exceed 150 characters']
    },
    type: {
      type: String,
      required: [true, 'Fertilizer type is required'],
      enum: {
        values: ['Urea', 'TSP', 'MOP', 'DAP', 'NPK', 'Gypsum', 'Zinc', 'Other'],
        message: 'Invalid fertilizer type'
      },
      index: true
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    category: {
      type: String,
      trim: true,
      maxlength: [100, 'Category cannot exceed 100 characters']
    },
    npkRatio: {
      type: String,
      trim: true,
      maxlength: [50, 'NPK ratio cannot exceed 50 characters']
    },
    usage: {
      type: String,
      trim: true,
      maxlength: [1000, 'Usage cannot exceed 1000 characters']
    },
    recommendedCrops: {
      type: [{ type: String, trim: true, maxlength: 50 }],
      default: undefined
    },
    nutrientComposition: {
      nitrogen: { type: Number, min: 0, default: 0 },
      phosphorus: { type: Number, min: 0, default: 0 },
      potassium: { type: Number, min: 0, default: 0 },
      sulfur: { type: Number, min: 0, default: 0 },
      zinc: { type: Number, min: 0, default: 0 }
    },
    unit: {
      type: String,
      enum: {
        values: ['kg', 'bag', 'ton'],
        message: 'Unit must be kg, bag or ton'
      },
      default: 'kg'
    },
    pricePerUnit: {
      type: Number,
      required: [true, 'Price per unit is required'],
      min: [0, 'Price cannot be negative']
    },
    centralStock: {
      type: Number,
      required: true,
      min: [0, 'Central stock cannot be negative'],
      default: 0
    },
    image: {
      type: mediaSchema,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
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

fertilizerSchema.index({ name: 'text', brand: 'text', description: 'text' });

const Fertilizer = mongoose.model('Fertilizer', fertilizerSchema);

export default Fertilizer;
