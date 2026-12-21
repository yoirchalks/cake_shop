import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { MAX_IMAGE_BYTES } from '../constants/upload.js';
import { HTTP_BAD_REQUEST } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

// Names are random so an uploaded filename can never traverse or overwrite.
const storage = multer.diskStorage({
  destination: path.resolve(env.UPLOAD_DIR),
  filename: (_request, file, callback) => {
    callback(null, `${crypto.randomUUID()}${EXTENSIONS[file.mimetype]}`);
  },
});

export const productImageUpload = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!EXTENSIONS[file.mimetype]) {
      callback(new ApiError(HTTP_BAD_REQUEST, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, WebP, or AVIF images are allowed'));
      return;
    }
    callback(null, true);
  },
}).single('image');
