import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as invoiceService from '../services/invoice.service.js';

export const createInvoice = asyncHandler(async (req, res) => {
  const result = await invoiceService.createInvoice(req.user._id, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Sale recorded successfully', data: result });
});

export const listInvoices = asyncHandler(async (req, res) => {
  const result = await invoiceService.listInvoices(req.user._id, req.query);
  return sendSuccess(res, { statusCode: 200, message: 'Invoices retrieved successfully', data: result });
});

export const getDealerDashboard = asyncHandler(async (req, res) => {
  const result = await invoiceService.getDealerDashboard(req.user._id);
  return sendSuccess(res, { statusCode: 200, message: 'Dashboard retrieved successfully', data: result });
});
