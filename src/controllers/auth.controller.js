import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful',
    data: result
  });
});

export const me = asyncHandler(async (req, res) => {
  const result = await authService.getCurrentUser(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Current user retrieved successfully',
    data: result
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(
    req.user._id,
    req.body.currentPassword,
    req.body.newPassword
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password changed successfully',
    data: result
  });
});
