import { body, query } from 'express-validator';

export const createAllocationRules = [
  body('dealerId').isMongoId().withMessage('Invalid dealer id'),
  body('fertilizerId').isMongoId().withMessage('Invalid fertilizer id'),
  body('quantity')
    .isFloat({ gt: 0 })
    .withMessage('Quantity must be greater than zero')
    .toFloat(),
  body('note')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Note must be a string')
    .bail()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Note cannot exceed 300 characters')
];

export const listAllocationsRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('dealerId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid dealer id'),
  query('fertilizerId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid fertilizer id')
];
