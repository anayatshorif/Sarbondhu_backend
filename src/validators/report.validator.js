import { query } from 'express-validator';

function dateRangeRules() {
  return [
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
}

export const dashboardRules = [...dateRangeRules()];

export const salesReportRules = [
  ...dateRangeRules(),
  query('dealerId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid dealer id'),
  query('fertilizerId')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid fertilizer id')
];

export const stockReportRules = [
  query('dealerId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid dealer id'),
  query('fertilizerId')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid fertilizer id')
];

export const dealerActivityRules = [
  ...dateRangeRules(),
  query('dealerId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid dealer id'),
  query('approvalStatus')
    .optional({ values: 'falsy' })
    .isIn(['pending', 'approved', 'rejected'])
    .withMessage('Approval status must be pending, approved or rejected')
];
