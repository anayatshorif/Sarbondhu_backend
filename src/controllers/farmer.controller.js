import { sendSuccess } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as farmerService from '../services/farmer.service.js';

export const listFertilizers = asyncHandler(async (req, res) => {
  const result = await farmerService.listFertilizers(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fertilizers retrieved successfully',
    data: result
  });
});

export const getFertilizerById = asyncHandler(async (req, res) => {
  const result = await farmerService.getFertilizerById(req.params.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Fertilizer retrieved successfully',
    data: result
  });
});

export const getFertilizerDealers = asyncHandler(async (req, res) => {
  const result = await farmerService.getFertilizerDealers(req.params.id, req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dealer availability retrieved successfully',
    data: result
  });
});

export const getNearbyDealers = asyncHandler(async (req, res) => {
  const result = await farmerService.getNearbyDealers(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Nearby dealers retrieved successfully',
    data: result
  });
});

export const listRecommendations = asyncHandler(async (req, res) => {
  const result = await farmerService.listCropRecommendations(req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Crop recommendations retrieved successfully',
    data: result
  });
});
