import cloudinary from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export function isAllowedImageType(mimetype) {
  return ALLOWED_IMAGE_MIME_TYPES.includes(mimetype);
}

function ensureCloudinaryConfigured() {
  if (!env.cloudinary.cloudName || !env.cloudinary.apiKey || !env.cloudinary.apiSecret) {
    throw new ApiError(503, 'Cloudinary is not configured');
  }
}

export function uploadImageBuffer(buffer, { folder }) {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image'
      },
      (error, result) => {
        if (error || !result) {
          reject(
            new ApiError(502, 'Failed to upload image to Cloudinary', [
              { field: 'file', message: error?.message || 'Upload failed' }
            ])
          );
          return;
        }

        resolve({
          publicId: result.public_id,
          secureUrl: result.secure_url
        });
      }
    );

    uploadStream.end(buffer);
  });
}

export async function deleteImage(publicId) {
  if (!publicId) return;

  ensureCloudinaryConfigured();

  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: 'image',
      invalidate: true
    });
  } catch (error) {
    throw new ApiError(502, 'Failed to delete image from Cloudinary', [
      { field: 'publicId', message: error.message || 'Deletion failed' }
    ]);
  }
}
