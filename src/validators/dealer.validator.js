import { body, param, query } from 'express-validator';

function validateLocationCoordinates(value, { req }) {
  if (!req.body.location) return true;
  if (
    !Array.isArray(value) ||
    value.length !== 2 ||
    typeof value[0] !== 'number' ||
    typeof value[1] !== 'number'
  ) {
    throw new Error('Coordinates must be [longitude, latitude]');
  }
  if (value[0] < -180 || value[0] > 180) {
    throw new Error('Longitude must be between -180 and 180');
  }
  if (value[1] < -90 || value[1] > 90) {
    throw new Error('Latitude must be between -90 and 90');
  }
  return true;
}

const dealerAccountRules = [
  body('name')
    .isString()
    .withMessage('Name must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('phone')
    .isString()
    .withMessage('Phone number must be a string')
    .bail()
    .trim()
    .matches(/^\+?[0-9]{10,15}$/)
    .withMessage('Phone number must be 10-15 digits'),
  body('email')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Email must be a string')
    .bail()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isString()
    .withMessage('Password must be a string')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters'),
  body('shopName')
    .isString()
    .withMessage('Shop name must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Shop name must be between 2 and 150 characters'),
  body('licenseNumber')
    .isString()
    .withMessage('License number must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('License number must be between 2 and 100 characters'),
  body('nidNumber')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('NID number must be a string')
    .bail()
    .trim()
    .isLength({ max: 30 })
    .withMessage('NID number cannot exceed 30 characters'),
  body('shopAddress')
    .isString()
    .withMessage('Shop address must be a string')
    .bail()
    .trim()
    .isLength({ min: 5, max: 300 })
    .withMessage('Shop address must be between 5 and 300 characters'),
  body('district')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('District must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('District cannot exceed 100 characters'),
  body('upazila')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Upazila must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Upazila cannot exceed 100 characters'),
  body('contactPhone')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Contact phone must be a string')
    .bail()
    .trim()
    .matches(/^\+?[0-9]{10,15}$/)
    .withMessage('Contact phone must be 10-15 digits'),
  body('location')
    .optional({ values: 'falsy' })
    .isObject()
    .withMessage('Location must be an object with coordinates'),
  body('location.coordinates').custom(validateLocationCoordinates)
];

export const adminCreateDealerRules = [
  ...dealerAccountRules,
  body('approvalStatus')
    .optional()
    .isIn(['pending', 'approved'])
    .withMessage('Approval status must be pending or approved')
];

export const listDealersRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('approvalStatus')
    .optional({ values: 'falsy' })
    .isIn(['pending', 'approved', 'rejected'])
    .withMessage('Approval status must be pending, approved or rejected'),
  query('search')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Search must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search cannot exceed 100 characters')
];

export const dealerIdRules = [param('id').isMongoId().withMessage('Invalid dealer id')];

export const updateDealerRules = [
  param('id').isMongoId().withMessage('Invalid dealer id'),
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
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('phone')
    .optional()
    .isString()
    .withMessage('Phone number must be a string')
    .bail()
    .trim()
    .matches(/^\+?[0-9]{10,15}$/)
    .withMessage('Phone number must be 10-15 digits'),
  body('shopName')
    .optional()
    .isString()
    .withMessage('Shop name must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Shop name must be between 2 and 150 characters'),
  body('licenseNumber')
    .optional()
    .isString()
    .withMessage('License number must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('License number must be between 2 and 100 characters'),
  body('nidNumber')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('NID number must be a string')
    .bail()
    .trim()
    .isLength({ max: 30 })
    .withMessage('NID number cannot exceed 30 characters'),
  body('shopAddress')
    .optional()
    .isString()
    .withMessage('Shop address must be a string')
    .bail()
    .trim()
    .isLength({ min: 5, max: 300 })
    .withMessage('Shop address must be between 5 and 300 characters'),
  body('district')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('District must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('District cannot exceed 100 characters'),
  body('upazila')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Upazila must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Upazila cannot exceed 100 characters'),
  body('contactPhone')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Contact phone must be a string')
    .bail()
    .trim()
    .matches(/^\+?[0-9]{10,15}$/)
    .withMessage('Contact phone must be 10-15 digits'),
  body('location').optional().isObject().withMessage('Location must be an object with coordinates'),
  body('location.coordinates').custom(validateLocationCoordinates),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean').toBoolean()
];

export const updateDealerApprovalRules = [
  param('id').isMongoId().withMessage('Invalid dealer id'),
  body('approvalStatus')
    .isIn(['approved', 'rejected'])
    .withMessage('Approval status must be approved or rejected'),
  body('rejectionReason')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Rejection reason must be a string')
    .bail()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Rejection reason cannot exceed 300 characters'),
  body().custom((value, { req }) => {
    if (req.body.approvalStatus === 'rejected' && !req.body.rejectionReason) {
      throw new Error('Rejection reason is required when rejecting a dealer');
    }
    return true;
  })
];

export const updateDealerProfileRules = [
  body().custom((value) => {
    if (!Object.keys(value || {}).length) {
      throw new Error('At least one field is required to update');
    }
    return true;
  }),
  body('shopName')
    .optional()
    .isString()
    .withMessage('Shop name must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage('Shop name must be between 2 and 150 characters'),
  body('shopAddress')
    .optional()
    .isString()
    .withMessage('Shop address must be a string')
    .bail()
    .trim()
    .isLength({ min: 5, max: 300 })
    .withMessage('Shop address must be between 5 and 300 characters'),
  body('district')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('District must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('District cannot exceed 100 characters'),
  body('upazila')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Upazila must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Upazila cannot exceed 100 characters'),
  body('contactPhone')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Contact phone must be a string')
    .bail()
    .trim()
    .matches(/^\+?[0-9]{10,15}$/)
    .withMessage('Contact phone must be 10-15 digits'),
  body('location').optional().isObject().withMessage('Location must be an object with coordinates'),
  body('location.coordinates').custom(validateLocationCoordinates)
];

export const dealerStockQueryRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('fertilizerId')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid fertilizer id')
];

export const createSaleRules = [
  body('fertilizerId').isMongoId().withMessage('Invalid fertilizer id'),
  body('quantity')
    .isFloat({ gt: 0 })
    .withMessage('Quantity must be greater than zero')
    .toFloat(),
  body('unitPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Unit price must be a non-negative number')
    .toFloat(),
  body('buyerName')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Buyer name must be a string')
    .bail()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Buyer name cannot exceed 100 characters'),
  body('buyerPhone')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Buyer phone must be a string')
    .bail()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Buyer phone cannot exceed 20 characters'),
  body('soldAt')
    .optional()
    .isISO8601()
    .withMessage('soldAt must be a valid ISO 8601 date')
    .toDate()
];

export const listSalesRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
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

export const resetDealerPasswordRules = [
  param('id').isMongoId().withMessage('Invalid dealer id'),
  body('newPassword')
    .isString()
    .withMessage('Password must be a string')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters')
];
