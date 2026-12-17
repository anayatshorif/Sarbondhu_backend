import { body, query } from 'express-validator';

export const createInvoiceRules = [
  body('items').isArray({ min: 1, max: 20 }).withMessage('Items must contain 1 to 20 lines'),
  body('items.*.fertilizerId').isMongoId().withMessage('Invalid fertilizer id'),
  body('items.*.quantity').isFloat({ gt: 0 }).withMessage('Quantity must be greater than zero').toFloat(),
  body('items').custom((items) => {
    const ids = items.map((item) => String(item?.fertilizerId));
    if (new Set(ids).size !== ids.length) {
      throw new Error('Each fertilizer can appear only once');
    }
    return true;
  }),
  body('buyerName')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Buyer name must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Buyer name cannot exceed 100 characters'),
  body('requestId')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Request id must be a string')
    .bail()
    .trim()
    .isLength({ max: 64 })
    .withMessage('Request id cannot exceed 64 characters'),
  body('buyerPhone')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Buyer phone must be a string')
    .bail()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Buyer phone cannot exceed 20 characters')
];

export const listInvoicesRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
];
