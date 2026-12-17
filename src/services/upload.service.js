import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

// Images are kept as files in env.uploadDir and served at /uploads/<publicId>.
// publicId is the file's path inside that folder, e.g. fertilizers/<id>/<uuid>.jpg.

const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export function isAllowedImageType(mimetype) {
  return ALLOWED_IMAGE_MIME_TYPES.includes(mimetype);
}

/** File extension from the file's real content, or null when it is not a JPEG, PNG or WEBP. */
export function detectImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'png';
  }
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return null;
}

function resolveInside(relative) {
  const root = path.resolve(env.uploadDir);
  const target = path.resolve(root, String(relative));
  if (path.isAbsolute(String(relative)) || !target.startsWith(root + path.sep)) {
    throw new ApiError(400, 'Invalid file path', [{ field: 'publicId', message: 'Invalid file path' }]);
  }
  return target;
}

export async function uploadImageBuffer(buffer, { folder }) {
  const extension = detectImageType(buffer);
  if (!extension) {
    throw new ApiError(400, 'Only JPEG, PNG and WEBP images are allowed', [
      { field: 'file', message: 'Only JPEG, PNG and WEBP images are allowed' }
    ]);
  }

  const publicId = path.posix.join(folder, `${randomUUID()}.${extension}`);
  const target = resolveInside(publicId);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer, { flag: 'wx' });

  return { publicId, secureUrl: `/uploads/${publicId}` };
}

export async function deleteImage(publicId) {
  if (!publicId) return;
  const target = resolveInside(publicId);
  try {
    await fs.unlink(target);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw new ApiError(500, 'Failed to delete image', [
        { field: 'publicId', message: error.message || 'Deletion failed' }
      ]);
    }
  }
}
