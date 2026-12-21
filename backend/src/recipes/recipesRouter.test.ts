import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const findUser = vi.fn();
vi.mock('../lib/prisma.js', () => ({ prisma: { user: { findUnique: findUser } } }));
const readRecipe = vi.fn();
vi.mock('./ollamaRecipeReader.js', () => ({ readRecipe }));

const { recipesRouter } = await import('./recipesRouter.js');
const { errorHandler } = await import('../middleware/error.js');
const { signToken } = await import('../utils/jwt.js');
const { OllamaError } = await import('../lib/ollama.js');

let server: Server;
let scanUrl: string;

beforeAll(async () => {
  const app = express();
  app.use('/api/recipes', recipesRouter);
  app.use(errorHandler);
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  scanUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/recipes/scan`;
});

afterAll(() => {
  server.close();
});

function scan(body: unknown, token?: string) {
  return fetch(scanUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

const image = { imageBase64: 'aW1hZ2U=', mimeType: 'image/jpeg' };

describe('POST /api/recipes/scan', () => {
  it('requires an admin', async () => {
    expect((await scan(image)).status).toBe(401);

    findUser.mockResolvedValue({ id: 'c1', role: 'customer' });
    expect((await scan(image, signToken({ sub: 'c1', role: 'customer' }))).status).toBe(403);
    expect(readRecipe).not.toHaveBeenCalled();
  });

  it('returns the scanned recipe to admins', async () => {
    findUser.mockResolvedValue({ id: 'a1', role: 'admin' });
    const recipe = { ingredients: [{ nameEn: 'sugar', nameHe: 'סוכר', quantity: 1, unit: 'cup' }] };
    readRecipe.mockResolvedValue(recipe);

    const response = await scan(image, signToken({ sub: 'a1', role: 'admin' }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(recipe);
  });

  it('reports Ollama failures and invalid bodies', async () => {
    findUser.mockResolvedValue({ id: 'a1', role: 'admin' });
    const token = signToken({ sub: 'a1', role: 'admin' });
    readRecipe.mockRejectedValue(new OllamaError('down'));

    expect((await scan(image, token)).status).toBe(503);
    expect((await scan({ imageBase64: '' }, token)).status).toBe(400);
  });
});
