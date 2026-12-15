import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as saleService from '../services/sale.service.js';

export const createSale = asyncHandler(async (req, res) => {
  const result = await saleService.recordSale(req.user._id, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Sale recorded successfully',
    data: result
  });
});

export const listSales = asyncHandler(async (req, res) => {
  const result = await saleService.listDealerSales(req.user._id, req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Sales history retrieved successfully',
    data: result
  });
});
