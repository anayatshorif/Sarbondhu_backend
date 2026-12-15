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
