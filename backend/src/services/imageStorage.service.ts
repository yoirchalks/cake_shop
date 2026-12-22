import crypto from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { HTTP_BAD_GATEWAY } from '../constants/http.js';
import { IMAGE_EXTENSIONS, UPLOADS_URL_PATH } from '../constants/upload.js';
import { cloudinary, CLOUDINARY_FOLDER, isCloudinaryConfigured } from '../lib/cloudinary.js';
import { ApiError } from '../utils/apiError.js';

const CLOUDINARY_UPLOAD_MARKER = '/upload/';

function uploadToCloudinary(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      // With a callback the SDK still rejects a promise it never returns; disabling it avoids an unhandled rejection.
      { folder: CLOUDINARY_FOLDER, resource_type: 'image', disable_promises: true },
      (error, result) => {
        if (error || !result) {
          console.error('Cloudinary upload failed', error);
          reject(new ApiError(HTTP_BAD_GATEWAY, 'UPLOAD_FAILED', 'Image upload failed'));
          return;
        }
        resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });
}

// Without Cloudinary credentials (local development), images are kept on disk and served from /uploads.
async function saveToDisk(file: Express.Multer.File): Promise<string> {
  // Names are random so an uploaded filename can never traverse or overwrite.
  const filename = `${crypto.randomUUID()}${IMAGE_EXTENSIONS[file.mimetype]}`;
  await writeFile(path.resolve(env.UPLOAD_DIR, filename), file.buffer);
  return `${UPLOADS_URL_PATH}/${filename}`;
}

export function saveProductImage(file: Express.Multer.File): Promise<string> {
  return isCloudinaryConfigured() ? uploadToCloudinary(file.buffer) : saveToDisk(file);
}

// Returns null for URLs that are not Cloudinary uploads.
export function cloudinaryPublicId(url: string): string | null {
  const index = url.indexOf(CLOUDINARY_UPLOAD_MARKER);
  if (!url.startsWith('https://res.cloudinary.com/') || index === -1) return null;
  return url
    .slice(index + CLOUDINARY_UPLOAD_MARKER.length)
    .replace(/^v\d+\//, '')
    .replace(/\.[^/.]+$/, '');
}

// Best-effort: a leftover image is harmless, a failed request is not.
export async function deleteProductImage(url: string | undefined): Promise<void> {
  if (!url) return;
  if (url.startsWith(`${UPLOADS_URL_PATH}/`)) {
    await unlink(path.resolve(env.UPLOAD_DIR, path.basename(url))).catch(() => undefined);
    return;
  }
  const publicId = cloudinaryPublicId(url);
  if (!publicId || !isCloudinaryConfigured()) return;
  await cloudinary.uploader.destroy(publicId).catch((error: unknown) => {
    console.error('Cloudinary delete failed', { publicId, error });
  });
}
