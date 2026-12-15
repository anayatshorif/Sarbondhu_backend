import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as allocationService from '../services/stockAllocation.service.js';

export const allocateStock = asyncHandler(async (req, res) => {
  const result = await allocationService.allocateStock(req.body, req.user._id);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Stock allocated successfully',
    data: result
  });
});

export const listAllocations = asyncHandler(async (req, res) => {
  const result = await allocationService.listAllocations(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Stock allocations retrieved successfully',
    data: result
  });
});
