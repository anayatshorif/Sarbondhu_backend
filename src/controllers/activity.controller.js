import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as activityService from '../services/activity.service.js';

export const listActivities = asyncHandler(async (req, res) => {
  const result = await activityService.listActivities(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Activity retrieved successfully',
    data: result
  });
});
