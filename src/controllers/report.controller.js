import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as reportService from '../services/report.service.js';

export const getDashboard = asyncHandler(async (req, res) => {
  const result = await reportService.getDashboard(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dashboard report retrieved successfully',
    data: result
  });
});

export const getSalesReport = asyncHandler(async (req, res) => {
  const result = await reportService.getSalesReport(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Sales report retrieved successfully',
    data: result
  });
});

export const getStockReport = asyncHandler(async (req, res) => {
  const result = await reportService.getStockReport(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Stock report retrieved successfully',
    data: result
  });
});

export const getDealerActivityReport = asyncHandler(async (req, res) => {
  const result = await reportService.getDealerActivityReport(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer activity report retrieved successfully',
    data: result
  });
});
