import { body } from 'express-validator';

export const deleteVerificationDocumentRules = [
  body('publicId')
    .isString()
    .withMessage('publicId must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('publicId is required')
    .isLength({ max: 200 })
    .withMessage('publicId cannot exceed 200 characters')
];
