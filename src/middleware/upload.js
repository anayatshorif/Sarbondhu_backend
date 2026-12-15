import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { isAllowedImageType } from '../services/upload.service.js';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_DOCUMENT_COUNT = 5;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: MAX_DOCUMENT_COUNT
  },
  fileFilter(req, file, cb) {
    if (!isAllowedImageType(file.mimetype)) {
      cb(
        new ApiError(400, 'Invalid file type. Only JPEG, PNG and WEBP images are allowed', [
          {
            field: file.fieldname || 'file',
            message: 'Only JPEG, PNG and WEBP images are allowed'
          }
        ])
      );
      return;
    }
    cb(null, true);
  }
});

function handleMulterError(middleware) {
  return (req, res, next) => {
    middleware(req, res, (error) => {
      if (!error) {
        return next();
      }

      if (error instanceof multer.MulterError) {
        let message = 'File upload failed';
        if (error.code === 'LIMIT_FILE_SIZE') {
          message = `Image size cannot exceed ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)}MB`;
        } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
          message = `Unexpected file field: ${error.field}`;
        } else if (error.code === 'LIMIT_FILE_COUNT') {
          message = `Too many files. Maximum is ${MAX_DOCUMENT_COUNT}`;
        }
        return next(new ApiError(400, message, [{ field: error.field || 'file', message }]));
      }

      return next(error);
    });
  };
}

export function uploadSingleImage(fieldName) {
  return handleMulterError(upload.single(fieldName));
}

export function uploadMultipleImages(fieldName, maxCount = MAX_DOCUMENT_COUNT) {
  return handleMulterError(upload.array(fieldName, maxCount));
}
