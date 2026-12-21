import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { HTTP_BAD_REQUEST } from '../constants/http.js';
import { ApiError } from '../utils/apiError.js';

function issuesToMessage(issues: readonly { path: PropertyKey[]; message: string }[]): string {
  return issues.map((issue) => `${issue.path.map(String).join('.')}: ${issue.message}`).join('; ');
}

export function parseOrThrow<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new ApiError(HTTP_BAD_REQUEST, 'VALIDATION_ERROR', issuesToMessage(result.error.issues));
  }
  return result.data;
}

export function validateBody<T>(schema: ZodType<T>) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    try {
      request.body = parseOrThrow(schema, request.body);
      next();
    } catch (error) {
      next(error);
    }
  };
}

// JSON fields ride in a `payload` form field alongside the multer-parsed file.
export function validateMultipartPayload<T>(schema: ZodType<T>) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    const raw: unknown = (request.body as Record<string, unknown> | undefined)?.payload;
    if (typeof raw !== 'string') {
      next(new ApiError(HTTP_BAD_REQUEST, 'VALIDATION_ERROR', 'Missing payload field'));
      return;
    }
    try {
      request.body = parseOrThrow(schema, JSON.parse(raw));
      next();
    } catch (error) {
      next(error instanceof SyntaxError ? new ApiError(HTTP_BAD_REQUEST, 'VALIDATION_ERROR', 'payload is not valid JSON') : error);
    }
  };
}
