import multer from 'multer';
import { IMAGE_EXTENSIONS, MAX_IMAGE_BYTES, MAX_PRODUCT_IMAGES } from '../constants/upload.js';
import { HTTP_BAD_REQUEST } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';

export const productImagesUpload = multer({
  // Kept in memory until the request is validated, then stored by imageStorage.service.
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_PRODUCT_IMAGES },
  fileFilter: (_request, file, callback) => {
    if (!IMAGE_EXTENSIONS[file.mimetype]) {
      callback(new ApiError(HTTP_BAD_REQUEST, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, WebP, or AVIF images are allowed'));
      return;
    }
    callback(null, true);
  },
}).array('images', MAX_PRODUCT_IMAGES);

// Parses the JSON `payload` field of a product update and rejects any file sent with it.
export const multipartFieldsOnly = multer().none();
