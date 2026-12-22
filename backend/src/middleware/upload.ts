import multer from 'multer';
import { IMAGE_EXTENSIONS, MAX_IMAGE_BYTES } from '../constants/upload.js';
import { HTTP_BAD_REQUEST } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';

export const productImageUpload = multer({
  // Kept in memory until the request is validated, then stored by imageStorage.service.
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!IMAGE_EXTENSIONS[file.mimetype]) {
      callback(new ApiError(HTTP_BAD_REQUEST, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, WebP, or AVIF images are allowed'));
      return;
    }
    callback(null, true);
  },
}).single('image');
