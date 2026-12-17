import ActivityLog from '../models/ActivityLog.js';

// Never throws: an activity entry must not break the action it records.
export async function logActivity({ action, targetType, targetName, details, performedBy }) {
  try {
    await ActivityLog.create({ action, targetType, targetName, details, performedBy });
  } catch (error) {
    console.error(`Failed to log activity ${action}:`, error.message);
  }
}

export async function listActivities(query = {}) {
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  const activities = await ActivityLog.find()
    .select('-__v -performedBy')
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .lean();
  return { activities };
}
