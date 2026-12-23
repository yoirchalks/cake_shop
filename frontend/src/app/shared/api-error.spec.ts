import { HttpErrorResponse } from '@angular/common/http';
import { adminErrorKey } from './api-error';

const FALLBACK = 'ADMIN.PRODUCTS.SAVE_ERROR';

function response(status: number, code?: string): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: code ? { code } : null });
}

describe('adminErrorKey', () => {
  it('names a known API error code', () => {
    expect(adminErrorKey(response(409, 'INGREDIENT_IN_USE'), FALLBACK)).toBe(
      'ADMIN.ERRORS.INGREDIENT_IN_USE',
    );
  });

  it('reports an unreachable server, an expired session and rate limiting', () => {
    expect(adminErrorKey(response(0), FALLBACK)).toBe('ADMIN.ERRORS.SERVER_UNREACHABLE');
    expect(adminErrorKey(response(401, 'SESSION_INVALID'), FALLBACK)).toBe(
      'ADMIN.ERRORS.NOT_AUTHORIZED',
    );
    expect(adminErrorKey(response(429, 'RATE_LIMITED'), FALLBACK)).toBe('ADMIN.ERRORS.RATE_LIMITED');
  });

  it('falls back for unknown codes and non-HTTP errors', () => {
    expect(adminErrorKey(response(500, 'INTERNAL_ERROR'), FALLBACK)).toBe(FALLBACK);
    expect(adminErrorKey(new Error('boom'), FALLBACK)).toBe(FALLBACK);
  });
});
