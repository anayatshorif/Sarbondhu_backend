import mongoose from 'mongoose';

export const ACTIVITY_ACTIONS = [
  'fertilizer_created',
  'fertilizer_updated',
  'fertilizer_deactivated',
  'dealer_created',
  'dealer_updated',
  'dealer_activated',
  'dealer_deactivated',
  'dealer_password_reset',
  'dealer_password_changed',
  'stock_set',
  'stock_adjusted',
  'sale_created'
];

const activityLogSchema = new mongoose.Schema(
  {
    action: { type: String, enum: ACTIVITY_ACTIONS, required: true },
    targetType: {
      type: String,
      enum: ['fertilizer', 'dealer', 'stock', 'sale', 'user'],
      required: true
    },
    targetName: { type: String, trim: true, maxlength: 200 },
    details: { type: String, trim: true, maxlength: 300 },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

activityLogSchema.index({ createdAt: -1 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

export default ActivityLog;
