import { param, query } from 'express-validator';

const fertilizerTypes = ['Urea', 'TSP', 'MOP', 'DAP', 'NPK', 'Gypsum', 'Zinc', 'Other'];

export const farmerListFertilizersRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('search')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Search must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search cannot exceed 100 characters'),
  query('type')
    .optional({ values: 'falsy' })
    .isIn(fertilizerTypes)
    .withMessage('Invalid fertilizer type'),
  query('minPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('minPrice must be a non-negative number')
    .toFloat(),
  query('maxPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('maxPrice must be a non-negative number')
    .toFloat(),
  query().custom((value, { req }) => {
    if (
      req.query.minPrice !== undefined &&
      req.query.maxPrice !== undefined &&
      req.query.minPrice > req.query.maxPrice
    ) {
      throw new Error('minPrice cannot be greater than maxPrice');
    }
    return true;
  })
];

export const farmerFertilizerIdRules = [param('id').isMongoId().withMessage('Invalid fertilizer id')];

export const farmerFertilizerDealersRules = [
  param('id').isMongoId().withMessage('Invalid fertilizer id'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('lat')
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage('lat must be between -90 and 90')
    .toFloat(),
  query('lng')
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage('lng must be between -180 and 180')
    .toFloat(),
  query('radius')
    .optional()
    .isFloat({ gt: 0, max: 500 })
    .withMessage('radius must be between 0 and 500 km')
    .toFloat(),
  query().custom((value, { req }) => {
    const hasLat = req.query.lat !== undefined;
    const hasLng = req.query.lng !== undefined;
    if (hasLat !== hasLng) {
      throw new Error('lat and lng must be provided together');
    }
    if (req.query.radius !== undefined && !(hasLat && hasLng)) {
      throw new Error('lat and lng are required when radius is provided');
    }
    return true;
  })
];

export const farmerNearbyDealersRules = [
  query('lat')
    .exists()
    .withMessage('lat is required')
    .bail()
    .isFloat({ min: -90, max: 90 })
    .withMessage('lat must be between -90 and 90')
    .toFloat(),
  query('lng')
    .exists()
    .withMessage('lng is required')
    .bail()
    .isFloat({ min: -180, max: 180 })
    .withMessage('lng must be between -180 and 180')
    .toFloat(),
  query('radius')
    .optional()
    .isFloat({ gt: 0, max: 500 })
    .withMessage('radius must be between 0 and 500 km')
    .toFloat(),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

export const farmerRecommendationsRules = [
  query('crop')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('crop must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('crop cannot exceed 100 characters'),
  query('season')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('season must be a string')
    .bail()
    .trim()
    .isLength({ max: 50 })
    .withMessage('season cannot exceed 50 characters'),
  query('soilType')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('soilType must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('soilType cannot exceed 100 characters'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];
