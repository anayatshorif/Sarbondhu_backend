import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as fertilizerService from '../services/fertilizer.service.js';
import * as mediaService from '../services/media.service.js';

export const createFertilizer = asyncHandler(async (req, res) => {
  const result = await fertilizerService.createFertilizer(req.body, req.user._id);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Fertilizer created successfully',
    data: result
  });
});

export const listFertilizers = asyncHandler(async (req, res) => {
  const result = await fertilizerService.listFertilizers(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fertilizers retrieved successfully',
    data: result
  });
});

export const getFertilizerById = asyncHandler(async (req, res) => {
  const result = await fertilizerService.getFertilizerById(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fertilizer retrieved successfully',
    data: result
  });
});

export const updateFertilizer = asyncHandler(async (req, res) => {
  const result = await fertilizerService.updateFertilizer(req.params.id, req.body, req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fertilizer updated successfully',
    data: result
  });
});

export const deactivateFertilizer = asyncHandler(async (req, res) => {
  const result = await fertilizerService.deactivateFertilizer(req.params.id, req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fertilizer deactivated successfully',
    data: result
  });
});

export const adjustCentralStock = asyncHandler(async (req, res) => {
  const result = await fertilizerService.adjustCentralStock(req.params.id, req.body, req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Central stock adjusted successfully',
    data: result
  });
});

export const uploadFertilizerImage = asyncHandler(async (req, res) => {
  const result = await mediaService.uploadFertilizerImage(req.params.id, req.file);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fertilizer image uploaded successfully',
    data: result
  });
});

export const deleteFertilizerImage = asyncHandler(async (req, res) => {
  const result = await mediaService.deleteFertilizerImage(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fertilizer image deleted successfully',
    data: result
  });
});
