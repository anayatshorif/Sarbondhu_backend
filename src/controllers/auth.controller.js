import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';

export const registerFarmer = asyncHandler(async (req, res) => {
  const result = await authService.registerFarmer(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Farmer registered successfully',
    data: result
  });
});

export const registerDealer = asyncHandler(async (req, res) => {
  const result = await authService.registerDealer(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Dealer registered successfully. Awaiting admin approval.',
    data: result
  });
});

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
