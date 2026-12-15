import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as dealerService from '../services/dealer.service.js';
import * as mediaService from '../services/media.service.js';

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

export const uploadProfilePicture = asyncHandler(async (req, res) => {
  const result = await mediaService.uploadDealerProfilePicture(req.user._id, req.file);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer profile picture uploaded successfully',
    data: result
  });
});

export const deleteProfilePicture = asyncHandler(async (req, res) => {
  const result = await mediaService.deleteDealerProfilePicture(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer profile picture deleted successfully',
    data: result
  });
});

export const uploadVerificationDocuments = asyncHandler(async (req, res) => {
  const result = await mediaService.uploadDealerVerificationDocuments(req.user._id, req.files);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Verification documents uploaded successfully',
    data: result
  });
});

export const deleteVerificationDocument = asyncHandler(async (req, res) => {
  const result = await mediaService.deleteDealerVerificationDocument(
    req.user._id,
    req.body.publicId
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Verification document deleted successfully',
    data: result
  });
});
