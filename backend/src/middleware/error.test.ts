import { describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { errorHandler } from './error.js';

function respond(error: unknown) {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  errorHandler(error, { method: 'POST', path: '/x' } as Request, { status } as unknown as Response, vi.fn());
  return { status, json };
}

describe('errorHandler', () => {
  it('answers malformed JSON with 400, not 500', () => {
    const { status, json } = respond(Object.assign(new SyntaxError('bad'), { type: 'entity.parse.failed' }));
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({ message: 'Request body is not valid JSON', code: 'INVALID_JSON' });
  });

  it('hides unexpected error details', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { status, json } = respond(new Error('SELECT * FROM secrets'));
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ code: 'INTERNAL_ERROR', message: 'Internal Server Error' }));
  });
});
