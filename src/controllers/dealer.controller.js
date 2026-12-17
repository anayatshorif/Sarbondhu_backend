import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as dealerService from '../services/dealer.service.js';
import * as dealerStockAdminService from '../services/dealerStockAdmin.service.js';
import * as mediaService from '../services/media.service.js';

export const createDealer = asyncHandler(async (req, res) => {
  const result = await dealerService.createDealerByAdmin(req.body, req.user._id);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Dealer created successfully',
    data: result
  });
});

export const listDealers = asyncHandler(async (req, res) => {
  const result = await dealerService.listDealers(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealers retrieved successfully',
    data: result
  });
});

export const getDealerById = asyncHandler(async (req, res) => {
  const result = await dealerService.getDealerById(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer retrieved successfully',
    data: result
  });
});

export const updateDealer = asyncHandler(async (req, res) => {
  const result = await dealerService.updateDealer(req.params.id, req.body, req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer updated successfully',
    data: result
  });
});

export const updateDealerApproval = asyncHandler(async (req, res) => {
  const result = await dealerService.updateDealerApproval(req.params.id, req.body, req.user._id);
  const message = req.body.approvalStatus === 'approved'
    ? 'Dealer approved successfully'
    : 'Dealer rejected successfully';

  return sendSuccess(res, {
    statusCode: 200,
    message,
    data: result
  });
});

export const resetDealerPassword = asyncHandler(async (req, res) => {
  const result = await dealerService.resetDealerPassword(req.params.id, req.body.newPassword, req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer password reset successfully',
    data: result
  });
});

export const getDealerStock = asyncHandler(async (req, res) => {
  const result = await dealerStockAdminService.getDealerStockForAdmin(req.params.id);
  return sendSuccess(res, { statusCode: 200, message: 'Dealer stock retrieved successfully', data: result });
});

export const setDealerStock = asyncHandler(async (req, res) => {
  const result = await dealerStockAdminService.setDealerStock(
    req.params.id,
    req.params.fertilizerId,
    req.body,
    req.user._id
  );
  return sendSuccess(res, { statusCode: 200, message: 'Dealer stock updated successfully', data: result });
});

export const adjustDealerStock = asyncHandler(async (req, res) => {
  const result = await dealerStockAdminService.adjustDealerStock(
    req.params.id,
    req.params.fertilizerId,
    req.body.delta,
    req.user._id
  );
  return sendSuccess(res, { statusCode: 200, message: 'Dealer stock adjusted successfully', data: result });
});

export const uploadDealerPhoto = asyncHandler(async (req, res) => {
  const result = await mediaService.uploadDealerPhotoById(req.params.id, req.file);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer photo uploaded successfully',
    data: result
  });
});

export const deleteDealerPhoto = asyncHandler(async (req, res) => {
  const result = await mediaService.deleteDealerPhotoById(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer photo deleted successfully',
    data: result
  });
});
