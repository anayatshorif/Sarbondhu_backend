import mongoose from 'mongoose';

const recommendationItemSchema = new mongoose.Schema(
  {
    fertilizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Fertilizer',
      required: [true, 'Fertilizer is required']
    },
    recommendedQuantityPerAcre: {
      type: Number,
      required: [true, 'Recommended quantity is required'],
      min: [0, 'Recommended quantity cannot be negative']
    },
    unit: {
      type: String,
      enum: ['kg', 'bag', 'ton'],
      default: 'kg'
    },
    applicationStage: {
      type: String,
      trim: true,
      maxlength: [100, 'Application stage cannot exceed 100 characters']
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters']
    }
  },
  { _id: false }
);

const cropRecommendationSchema = new mongoose.Schema(
  {
    cropName: {
      type: String,
      required: [true, 'Crop name is required'],
      trim: true,
      maxlength: [100, 'Crop name cannot exceed 100 characters'],
      index: true
    },
    season: {
      type: String,
      trim: true,
      maxlength: [50, 'Season cannot exceed 50 characters']
    },
    soilType: {
      type: String,
      trim: true,
      maxlength: [100, 'Soil type cannot exceed 100 characters']
    },
    items: {
      type: [recommendationItemSchema],
      required: true,
      validate: {
        validator(value) {
          return Array.isArray(value) && value.length > 0;
        },
        message: 'At least one recommendation item is required'
      }
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters']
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

cropRecommendationSchema.index({ cropName: 1, season: 1, soilType: 1 });

const CropRecommendation = mongoose.model('CropRecommendation', cropRecommendationSchema);

export default CropRecommendation;
