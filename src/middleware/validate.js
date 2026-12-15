import { validationResult } from 'express-validator';
import { sendError } from '../utils/ApiResponse.js';

export function validate(req, res, next) {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map((error) => ({
    field: error.path || 'body',
    message: error.msg
  }));

  return sendError(res, {
    statusCode: 400,
    message: 'Validation failed',
    errors
  });
}
