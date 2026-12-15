import { query } from 'express-validator';

export const listStockMovementsRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('scope')
    .optional({ values: 'falsy' })
    .isIn(['central', 'dealer'])
    .withMessage('Scope must be central or dealer'),
  query('type')
    .optional({ values: 'falsy' })
    .isIn(['central_add', 'central_adjust', 'allocation', 'sale', 'dealer_adjust'])
    .withMessage('Invalid stock movement type'),
  query('dealerId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid dealer id'),
  query('fertilizerId')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid fertilizer id'),
  query('from')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('from must be a valid ISO 8601 date')
    .toDate(),
  query('to')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('to must be a valid ISO 8601 date')
    .toDate(),
  query().custom((value, { req }) => {
    if (req.query.from && req.query.to && req.query.from > req.query.to) {
      throw new Error('from must be earlier than or equal to to');
    }
    return true;
  })
];
