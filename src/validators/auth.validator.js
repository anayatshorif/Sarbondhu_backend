import { body } from 'express-validator';

const phoneRule = () =>
  body('phone')
    .isString()
    .withMessage('Phone number must be a string')
    .bail()
    .trim()
    .matches(/^\+?[0-9]{10,15}$/)
    .withMessage('Phone number must be 10-15 digits');

const emailRule = () =>
  body('email')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Email must be a string')
    .bail()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail();

const passwordRule = () =>
  body('password')
    .isString()
    .withMessage('Password must be a string')
    .bail()
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters');

const nameRule = () =>
  body('name')
    .isString()
    .withMessage('Name must be a string')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters');

export const registerFarmerRules = [nameRule(), phoneRule(), emailRule(), passwordRule()];

export const registerDealerRules = [
  nameRule(),
  phoneRule(),
  emailRule(),
  passwordRule(),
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
  body('location.coordinates')
    .custom((value, { req }) => {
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
    })
];

export const loginRules = [
  body('phone')
    .optional({ values: 'falsy' })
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
    .notEmpty()
    .withMessage('Password is required'),
  body().custom((value, { req }) => {
    if (!req.body.phone && !req.body.email) {
      throw new Error('Phone or email is required');
    }
    return true;
  })
];
