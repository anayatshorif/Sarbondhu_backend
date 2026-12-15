import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as stockMovementService from '../services/stockMovement.service.js';

export const listStockMovements = asyncHandler(async (req, res) => {
  const result = await stockMovementService.listStockMovements(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Stock movements retrieved successfully',
    data: result
  });
});
