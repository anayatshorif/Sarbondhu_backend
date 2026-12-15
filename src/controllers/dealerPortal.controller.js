import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as dealerService from '../services/dealer.service.js';

export const getProfile = asyncHandler(async (req, res) => {
  const result = await dealerService.getDealerProfile(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer profile retrieved successfully',
    data: result
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const result = await dealerService.updateDealerProfile(req.user._id, req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer profile updated successfully',
    data: result
  });
});

export const getStock = asyncHandler(async (req, res) => {
  const result = await dealerService.getDealerStock(req.user._id, req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer stock retrieved successfully',
    data: result
  });
});
