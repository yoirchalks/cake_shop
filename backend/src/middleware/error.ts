import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { HTTP_BAD_REQUEST, HTTP_INTERNAL_SERVER_ERROR, HTTP_NOT_FOUND, HTTP_PAYLOAD_TOO_LARGE } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';
import { mapKnownError } from '../utils/mapError.js';

const ERROR_ID_LENGTH = 8;

// body-parser's own errors aren't ApiErrors; they're identified by `type`.
function bodyParserErrorType(error: unknown): unknown {
  return typeof error === 'object' && error !== null ? (error as { type?: unknown }).type : undefined;
}

export function notFoundHandler(_request: Request, response: Response): void {
  response.status(HTTP_NOT_FOUND).json({ message: 'Not found', code: 'NOT_FOUND' });
}

// Sends only { message, code }; never stacks, SQL, or ORM details.
export function errorHandler(error: unknown, request: Request, response: Response, _next: NextFunction): void {
  const known = error instanceof ApiError ? error : mapKnownError(error);
  if (known) {
    if (known.status >= HTTP_INTERNAL_SERVER_ERROR) {
      console.error(`${request.method} ${request.path} (${known.code})`, error);
    }
    response.status(known.status).json({ message: known.message, code: known.code });
    return;
  }

  const bodyError = bodyParserErrorType(error);
  if (bodyError === 'entity.too.large') {
    response.status(HTTP_PAYLOAD_TOO_LARGE).json({ message: 'Request body is too large', code: 'PAYLOAD_TOO_LARGE' });
    return;
  }
  if (bodyError === 'entity.parse.failed') {
    response.status(HTTP_BAD_REQUEST).json({ message: 'Request body is not valid JSON', code: 'INVALID_JSON' });
    return;
  }

  // The errorId ties this log line to the 500 the client sees.
  const errorId = randomUUID().slice(0, ERROR_ID_LENGTH);
  console.error(`Unhandled error ${errorId} on ${request.method} ${request.path}`, error);
  response.status(HTTP_INTERNAL_SERVER_ERROR).json({ message: 'Internal Server Error', code: 'INTERNAL_ERROR', errorId });
}
