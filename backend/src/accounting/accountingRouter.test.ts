import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const findUser = vi.fn();
const createReceipt = vi.fn();
const createIncome = vi.fn();
const createExpense = vi.fn();
const updateIncome = vi.fn();
const updateExpense = vi.fn();
const deleteIncome = vi.fn();
const deleteExpense = vi.fn();
const countExpenses = vi.fn();
const deleteReceipt = vi.fn();
vi.mock('../lib/prisma.js', () => {
  const prisma = {
    user: { findUnique: findUser },
    receipt: { create: createReceipt, delete: deleteReceipt },
    income: { create: createIncome, update: updateIncome, delete: deleteIncome },
    expense: {
      create: createExpense,
      update: updateExpense,
      delete: deleteExpense,
      count: countExpenses,
    },
    $transaction: (run: (tx: unknown) => Promise<unknown>) => run(prisma),
  };
  return { prisma };
});

const { accountingRouter } = await import('./accountingRouter.js');
const { errorHandler } = await import('../middleware/error.js');
const { signToken } = await import('../utils/jwt.js');

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const app = express();
  app.use('/api/accounting', accountingRouter);
  app.use(errorHandler);
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/accounting`;
});

afterAll(() => {
  server.close();
});

const receipt = {
  vendor: 'Shufersal',
  purchasedOn: '2026-12-18',
  totalNis: 9.8,
  items: [{ description: 'Flour', quantity: 2, amountNis: 9.8 }],
};

function post(path: string, body: unknown, token?: string, method = 'POST') {
  return fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

describe('accountingRouter access control', () => {
  it('rejects requests without a token', async () => {
    expect((await fetch(`${baseUrl}/summary`)).status).toBe(401);
    expect(
      (await post('/receipts/scan', { imageBase64: 'x', mimeType: 'image/jpeg' })).status,
    ).toBe(401);
    expect((await post('/receipts', receipt)).status).toBe(401);
    expect((await post('/entries', {})).status).toBe(401);
    expect(createReceipt).not.toHaveBeenCalled();
  });

  it('forbids customers', async () => {
    findUser.mockResolvedValue({ id: 'c1', role: 'customer' });
    const response = await post('/receipts', receipt, signToken({ sub: 'c1', role: 'customer' }));

    expect(response.status).toBe(403);
    expect(createReceipt).not.toHaveBeenCalled();
  });

  it('lets admins save receipts and rejects invalid bodies', async () => {
    findUser.mockResolvedValue({ id: 'a1', role: 'admin' });
    createReceipt.mockResolvedValue({ id: 'r1', expenses: [] });
    const token = signToken({ sub: 'a1', role: 'admin' });

    expect((await post('/receipts', { ...receipt, items: [] }, token)).status).toBe(400);
    expect((await post('/receipts', receipt, token)).status).toBe(201);
    expect(createReceipt).toHaveBeenCalledOnce();
  });
});

describe('manual accounting entries', () => {
  const entry = { kind: 'income', description: 'Catering', amountNis: 250.5, date: '2026-12-20' };

  it('forbids customers', async () => {
    findUser.mockResolvedValue({ id: 'c1', role: 'customer' });
    const response = await post('/entries', entry, signToken({ sub: 'c1', role: 'customer' }));

    expect(response.status).toBe(403);
    expect(createIncome).not.toHaveBeenCalled();
  });

  it('records income and expenses on the given day', async () => {
    findUser.mockResolvedValue({ id: 'a1', role: 'admin' });
    createIncome.mockResolvedValue({ id: 'i1' });
    createExpense.mockResolvedValue({ id: 'e1' });
    const token = signToken({ sub: 'a1', role: 'admin' });

    expect((await post('/entries', entry, token)).status).toBe(201);
    expect(createIncome).toHaveBeenCalledWith({
      data: { description: 'Catering', amountNis: 250.5, receivedOn: new Date('2026-12-20T00:00:00Z') },
    });

    expect((await post('/entries', { ...entry, kind: 'expense' }, token)).status).toBe(201);
    expect(createExpense).toHaveBeenCalledWith({
      data: { description: 'Catering', amountNis: 250.5, spentOn: new Date('2026-12-20T00:00:00Z') },
    });
  });

  it('rejects invalid entries', async () => {
    findUser.mockResolvedValue({ id: 'a1', role: 'admin' });
    const token = signToken({ sub: 'a1', role: 'admin' });
    createIncome.mockClear();

    for (const invalid of [
      { ...entry, kind: 'refund' },
      { ...entry, description: '  ' },
      { ...entry, amountNis: 0 },
      { ...entry, amountNis: -5 },
      { ...entry, amountNis: 1.234 },
      { ...entry, date: '20/12/2026' },
    ]) {
      expect((await post('/entries', invalid, token)).status).toBe(400);
    }
    expect(createIncome).not.toHaveBeenCalled();
  });
});

describe('editing and deleting entries', () => {
  const update = { description: 'Flour', amountNis: 12.5, date: '2026-12-21' };
  const adminToken = () => signToken({ sub: 'a1', role: 'admin' });

  it('requires an admin', async () => {
    expect((await post('/entries/income/i1', update, undefined, 'PATCH')).status).toBe(401);
    findUser.mockResolvedValue({ id: 'c1', role: 'customer' });
    const customer = signToken({ sub: 'c1', role: 'customer' });
    expect((await post('/entries/income/i1', update, customer, 'PATCH')).status).toBe(403);
    expect((await post('/entries/expense/e1', undefined, customer, 'DELETE')).status).toBe(403);
    expect(updateIncome).not.toHaveBeenCalled();
    expect(deleteExpense).not.toHaveBeenCalled();
  });

  it('updates income and expenses', async () => {
    findUser.mockResolvedValue({ id: 'a1', role: 'admin' });
    updateIncome.mockResolvedValue({ id: 'i1' });
    updateExpense.mockResolvedValue({ id: 'e1' });
    const day = new Date('2026-12-21T00:00:00Z');

    expect((await post('/entries/income/i1', update, adminToken(), 'PATCH')).status).toBe(200);
    expect(updateIncome).toHaveBeenCalledWith({
      where: { id: 'i1' },
      data: { description: 'Flour', amountNis: 12.5, receivedOn: day },
    });
    expect((await post('/entries/expense/e1', update, adminToken(), 'PATCH')).status).toBe(200);
    expect(updateExpense).toHaveBeenCalledWith({
      where: { id: 'e1' },
      data: { description: 'Flour', amountNis: 12.5, spentOn: day },
    });
  });

  it('rejects an unknown kind or invalid body', async () => {
    findUser.mockResolvedValue({ id: 'a1', role: 'admin' });
    updateIncome.mockClear();

    expect((await post('/entries/refund/x1', update, adminToken(), 'PATCH')).status).toBe(400);
    expect((await post('/entries/refund/x1', undefined, adminToken(), 'DELETE')).status).toBe(400);
    expect(
      (await post('/entries/income/i1', { ...update, amountNis: 0 }, adminToken(), 'PATCH')).status,
    ).toBe(400);
    expect(updateIncome).not.toHaveBeenCalled();
  });

  it('deletes income', async () => {
    findUser.mockResolvedValue({ id: 'a1', role: 'admin' });
    deleteIncome.mockResolvedValue({ id: 'i1' });

    expect((await post('/entries/income/i1', undefined, adminToken(), 'DELETE')).status).toBe(204);
    expect(deleteIncome).toHaveBeenCalledWith({ where: { id: 'i1' } });
  });

  it('removes a receipt once its last expense is deleted', async () => {
    findUser.mockResolvedValue({ id: 'a1', role: 'admin' });
    deleteExpense.mockResolvedValue({ id: 'e1', receiptId: 'r1' });
    deleteReceipt.mockClear();

    countExpenses.mockResolvedValueOnce(1);
    expect((await post('/entries/expense/e1', undefined, adminToken(), 'DELETE')).status).toBe(204);
    expect(deleteReceipt).not.toHaveBeenCalled();

    countExpenses.mockResolvedValueOnce(0);
    expect((await post('/entries/expense/e1', undefined, adminToken(), 'DELETE')).status).toBe(204);
    expect(deleteReceipt).toHaveBeenCalledWith({ where: { id: 'r1' } });
  });
});
