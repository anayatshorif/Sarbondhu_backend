import mongoose from 'mongoose';
import mediaSchema from './shared/media.schema.js';

const pointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator(value) {
          return (
            Array.isArray(value) &&
            value.length === 2 &&
            value[0] >= -180 &&
            value[0] <= 180 &&
            value[1] >= -90 &&
            value[1] <= 90
          );
        },
        message: 'Coordinates must be [longitude, latitude]'
      }
    }
  },
  { _id: false }
);

const dealerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Dealer user account is required'],
      unique: true
    },
    shopName: {
      type: String,
      required: [true, 'Shop name is required'],
      trim: true,
      maxlength: [150, 'Shop name cannot exceed 150 characters']
    },
    licenseNumber: {
      type: String,
      required: [true, 'License number is required'],
      trim: true,
      unique: true,
      maxlength: [100, 'License number cannot exceed 100 characters']
    },
    nidNumber: {
      type: String,
      trim: true,
      maxlength: [30, 'NID number cannot exceed 30 characters']
    },
    shopAddress: {
      type: String,
      required: [true, 'Shop address is required'],
      trim: true,
      maxlength: [300, 'Shop address cannot exceed 300 characters']
    },
    district: {
      type: String,
      trim: true,
      maxlength: [100, 'District cannot exceed 100 characters']
    },
    upazila: {
      type: String,
      trim: true,
      maxlength: [100, 'Upazila cannot exceed 100 characters']
    },
    contactPhone: {
      type: String,
      trim: true,
      match: [/^\+?[0-9]{10,15}$/, 'Contact phone must be 10-15 digits']
    },
    location: {
      type: pointSchema,
      default: undefined
    },
    profilePicture: {
      type: mediaSchema,
      default: null
    },
    verificationDocuments: {
      type: [mediaSchema],
      default: []
    },
    approvalStatus: {
      type: String,
      enum: {
        values: ['pending', 'approved', 'rejected'],
        message: 'Approval status must be pending, approved or rejected'
      },
      default: 'pending',
      index: true
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    approvedAt: {
      type: Date,
      default: null
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [300, 'Rejection reason cannot exceed 300 characters']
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

dealerSchema.index({ location: '2dsphere' });

const Dealer = mongoose.model('Dealer', dealerSchema);

export default Dealer;
