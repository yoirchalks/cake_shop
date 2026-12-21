import { Prisma } from '@prisma/client';
import { MulterError } from 'multer';
import { HTTP_BAD_REQUEST, HTTP_CONFLICT, HTTP_NOT_FOUND, HTTP_PAYLOAD_TOO_LARGE } from '../constants/http.js';
import { ApiError } from './apiError.js';

const PRISMA_UNIQUE_VIOLATION = 'P2002';
const PRISMA_FOREIGN_KEY_VIOLATION = 'P2003';
const PRISMA_RECORD_NOT_FOUND = 'P2025';

// Returns null for unrecognised errors so they surface as a generic 500.
export function mapKnownError(error: unknown): ApiError | null {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === PRISMA_UNIQUE_VIOLATION) {
      return new ApiError(HTTP_CONFLICT, 'DUPLICATE', 'That value is already taken');
    }
    if (error.code === PRISMA_FOREIGN_KEY_VIOLATION) {
      return new ApiError(HTTP_CONFLICT, 'IN_USE', 'The record is still in use');
    }
    if (error.code === PRISMA_RECORD_NOT_FOUND) {
      return new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Record not found');
    }
  }
  if (error instanceof MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return new ApiError(HTTP_PAYLOAD_TOO_LARGE, 'IMAGE_TOO_LARGE', 'Image is too large');
    }
    return new ApiError(HTTP_BAD_REQUEST, 'UPLOAD_REJECTED', 'Image upload was rejected');
  }
  return null;
}
