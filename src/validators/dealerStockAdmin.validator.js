import { body, param } from 'express-validator';

const ids = [
  param('id').isMongoId().withMessage('Invalid dealer id'),
  param('fertilizerId').isMongoId().withMessage('Invalid fertilizer id')
];

export const dealerStockListRules = [param('id').isMongoId().withMessage('Invalid dealer id')];

export const setDealerStockRules = [
  ...ids,
  body('quantity').isFloat({ min: 0 }).withMessage('Quantity must be zero or more').toFloat(),
  body('sellingPrice')
    .optional({ values: 'null' })
    .isFloat({ min: 0 })
    .withMessage('Selling price must be zero or more')
    .toFloat()
];

export const adjustDealerStockRules = [
  ...ids,
  body('delta')
    .isFloat()
    .withMessage('Delta must be a number')
    .bail()
    .toFloat()
    .custom((value) => value !== 0)
    .withMessage('Delta cannot be zero')
];
