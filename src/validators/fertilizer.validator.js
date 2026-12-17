import { body, param, query } from 'express-validator';

const nutrientFields = ['nitrogen', 'phosphorus', 'potassium', 'sulfur', 'zinc'];

export const createFertilizerRules = [
  body('name')
    .isString()
    .withMessage('Name must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Name must be between 2 and 150 characters'),
  body('brand')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Brand must be a string')
    .bail()
    .trim()
    .isLength({ max: 150 })
    .withMessage('Brand cannot exceed 150 characters'),
  body('type')
    .isString()
    .withMessage('Type must be a string')
    .bail()
    .isIn(['Urea', 'TSP', 'MOP', 'DAP', 'NPK', 'Gypsum', 'Zinc', 'Other'])
    .withMessage('Invalid fertilizer type'),
  body('description')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Description must be a string')
    .bail()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('category')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Category must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Category cannot exceed 100 characters'),
  body('npkRatio')
    .optional({ values: 'null' })
    .isString()
    .withMessage('NPK ratio must be a string')
    .bail()
    .trim()
    .isLength({ max: 50 })
    .withMessage('NPK ratio cannot exceed 50 characters'),
  body('usage')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Usage must be a string')
    .bail()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Usage cannot exceed 1000 characters'),
  body('recommendedCrops')
    .optional({ values: 'null' })
    .isArray({ max: 20 })
    .withMessage('Recommended crops must be a list of at most 20 items'),
  body('recommendedCrops.*')
    .isString()
    .withMessage('Each crop must be a string')
    .bail()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Each crop must be between 1 and 50 characters'),
  ...nutrientFields.map((field) =>
    body(`nutrientComposition.${field}`)
      .optional()
      .isFloat({ min: 0 })
      .withMessage(`${field} must be a non-negative number`)
      .toFloat()
  ),
  body('unit')
    .optional()
    .isIn(['kg', 'bag', 'ton'])
    .withMessage('Unit must be kg, bag or ton'),
  body('pricePerUnit')
    .isFloat({ min: 0 })
    .withMessage('Price per unit must be a non-negative number')
    .toFloat(),
  body('centralStock')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Central stock must be a non-negative number')
    .toFloat(),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean').toBoolean()
];

export const updateFertilizerRules = [
  param('id').isMongoId().withMessage('Invalid fertilizer id'),
  body().custom((value) => {
    if (!Object.keys(value || {}).length) {
      throw new Error('At least one field is required to update');
    }
    return true;
  }),
  body('name')
    .optional()
    .isString()
    .withMessage('Name must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Name must be between 2 and 150 characters'),
  body('brand')
    .optional()
    .isString()
    .withMessage('Brand must be a string')
    .bail()
    .trim()
    .isLength({ max: 150 })
    .withMessage('Brand cannot exceed 150 characters'),
  body('type')
    .optional()
    .isIn(['Urea', 'TSP', 'MOP', 'DAP', 'NPK', 'Gypsum', 'Zinc', 'Other'])
    .withMessage('Invalid fertilizer type'),
  body('description')
    .optional()
    .isString()
    .withMessage('Description must be a string')
    .bail()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('category')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Category must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Category cannot exceed 100 characters'),
  body('npkRatio')
    .optional({ values: 'null' })
    .isString()
    .withMessage('NPK ratio must be a string')
    .bail()
    .trim()
    .isLength({ max: 50 })
    .withMessage('NPK ratio cannot exceed 50 characters'),
  body('usage')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Usage must be a string')
    .bail()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Usage cannot exceed 1000 characters'),
  body('recommendedCrops')
    .optional({ values: 'null' })
    .isArray({ max: 20 })
    .withMessage('Recommended crops must be a list of at most 20 items'),
  body('recommendedCrops.*')
    .isString()
    .withMessage('Each crop must be a string')
    .bail()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Each crop must be between 1 and 50 characters'),
  ...nutrientFields.map((field) =>
    body(`nutrientComposition.${field}`)
      .optional()
      .isFloat({ min: 0 })
      .withMessage(`${field} must be a non-negative number`)
      .toFloat()
  ),
  body('unit').optional().isIn(['kg', 'bag', 'ton']).withMessage('Unit must be kg, bag or ton'),
  body('pricePerUnit')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price per unit must be a non-negative number')
    .toFloat(),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean').toBoolean()
];

export const fertilizerIdRules = [param('id').isMongoId().withMessage('Invalid fertilizer id')];

export const listFertilizersRules = [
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
    .isIn(['Urea', 'TSP', 'MOP', 'DAP', 'NPK', 'Gypsum', 'Zinc', 'Other'])
    .withMessage('Invalid fertilizer type'),
  query('isActive')
    .optional({ values: 'falsy' })
    .isBoolean()
    .withMessage('isActive must be true or false')
    .toBoolean()
];

export const adjustCentralStockRules = [
  param('id').isMongoId().withMessage('Invalid fertilizer id'),
  body('quantity')
    .isFloat({ gt: 0 })
    .withMessage('Quantity must be greater than zero')
    .toFloat(),
  body('action')
    .isString()
    .withMessage('Action must be a string')
    .bail()
    .isIn(['add', 'remove'])
    .withMessage('Action must be add or remove'),
  body('note')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Note must be a string')
    .bail()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Note cannot exceed 300 characters')
];
