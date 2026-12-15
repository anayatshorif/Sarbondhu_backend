import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { sendError } from '../utils/ApiResponse.js';

export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || [];

  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}`;
    errors = [{ field: err.path, message: `Invalid value for ${err.path}` }];
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate value';
    errors = Object.keys(err.keyValue || {}).map((field) => ({
      field,
      message: `${field} already exists`
    }));
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload';
    errors = [{ field: 'body', message: 'Malformed JSON' }];
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error(err);
  }

  return sendError(res, { statusCode, message, errors });
}
