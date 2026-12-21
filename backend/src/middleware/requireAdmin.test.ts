import { describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { AUTH_USER_KEY } from '../constants/auth.js';

vi.mock('../lib/prisma.js', () => ({ prisma: {} }));
const { requireAdmin } = await import('./requireAdmin.js');

function run(role: 'admin' | 'customer') {
  const next = vi.fn();
  requireAdmin({ [AUTH_USER_KEY]: { id: 'u1', role } } as unknown as Request, {} as Response, next);
  return next;
}

describe('requireAdmin', () => {
  it('forbids customers', () => {
    expect(run('customer')).toHaveBeenCalledWith(expect.objectContaining({ status: 403, code: 'FORBIDDEN' }));
  });

  it('lets admins through', () => {
    expect(run('admin')).toHaveBeenCalledWith();
  });
});
