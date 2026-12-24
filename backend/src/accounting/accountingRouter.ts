import express, { Router } from 'express';
import { DateTime } from 'luxon';
import { HTTP_BAD_REQUEST, HTTP_NO_CONTENT, HTTP_SERVICE_UNAVAILABLE } from '../constants/http.js';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { ApiError } from '../utils/apiError.js';
import { OllamaError } from '../lib/ollama.js';
import { readReceipt } from './ollamaReceiptReader.js';
import { ADMIN_VISIBLE_ORDER_WHERE } from '../domain/orderStatus.js';
import {
  entryParamsSchema,
  entryUpdateRequestSchema,
  manualEntryRequestSchema,
  saveReceiptRequestSchema,
  scanReceiptRequestSchema,
} from './receiptSchema.js';

const shopZone = 'Asia/Jerusalem';

export const accountingRouter = Router();

accountingRouter.use(requireAuth, requireAdmin, express.json({ limit: '15mb' }));

accountingRouter.post('/receipts/scan', async (request, response) => {
  const parsed = scanReceiptRequestSchema.safeParse(request.body);
  if (!parsed.success) {
    throw new ApiError(HTTP_BAD_REQUEST, 'INVALID_REQUEST', 'Invalid request body');
  }

  try {
    response.json(await readReceipt(parsed.data.imageBase64));
  } catch (error) {
    if (error instanceof OllamaError) {
      console.error(error);
      throw new ApiError(
        HTTP_SERVICE_UNAVAILABLE,
        'RECEIPT_READER_FAILED',
        'Could not read the receipt',
      );
    }
    throw error;
  }
});

accountingRouter.post('/receipts', async (request, response) => {
  const parsed = saveReceiptRequestSchema.safeParse(request.body);
  if (!parsed.success) {
    throw new ApiError(HTTP_BAD_REQUEST, 'INVALID_REQUEST', 'Invalid request body');
  }

  const { vendor, purchasedOn, totalNis, items } = parsed.data;
  const spentOn = new Date(`${purchasedOn}T00:00:00Z`);
  const receipt = await prisma.receipt.create({
    data: {
      vendor: vendor || null,
      purchasedOn: spentOn,
      totalNis,
      expenses: {
        create: items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          amountNis: item.amountNis,
          spentOn,
        })),
      },
    },
    include: { expenses: true },
  });

  response.status(201).json(receipt);
});

accountingRouter.post('/entries', async (request, response) => {
  const parsed = manualEntryRequestSchema.safeParse(request.body);
  if (!parsed.success) {
    throw new ApiError(HTTP_BAD_REQUEST, 'INVALID_REQUEST', 'Invalid request body');
  }

  const { kind, description, amountNis, date } = parsed.data;
  const day = new Date(`${date}T00:00:00Z`);
  const entry =
    kind === 'income'
      ? await prisma.income.create({ data: { description, amountNis, receivedOn: day } })
      : await prisma.expense.create({ data: { description, amountNis, spentOn: day } });

  response.status(201).json(entry);
});

function parseEntryParams(params: unknown) {
  const parsed = entryParamsSchema.safeParse(params);
  if (!parsed.success) {
    throw new ApiError(HTTP_BAD_REQUEST, 'INVALID_REQUEST', 'Invalid entry');
  }
  return parsed.data;
}

accountingRouter.patch('/entries/:kind/:id', async (request, response) => {
  const { kind, id } = parseEntryParams(request.params);
  const parsed = entryUpdateRequestSchema.safeParse(request.body);
  if (!parsed.success) {
    throw new ApiError(HTTP_BAD_REQUEST, 'INVALID_REQUEST', 'Invalid request body');
  }

  const { description, amountNis, date } = parsed.data;
  const day = new Date(`${date}T00:00:00Z`);
  const entry =
    kind === 'income'
      ? await prisma.income.update({
          where: { id },
          data: { description, amountNis, receivedOn: day },
        })
      : await prisma.expense.update({
          where: { id },
          data: { description, amountNis, spentOn: day },
        });

  response.json(entry);
});

accountingRouter.delete('/entries/:kind/:id', async (request, response) => {
  const { kind, id } = parseEntryParams(request.params);
  if (kind === 'income') {
    await prisma.income.delete({ where: { id } });
  } else {
    await prisma.$transaction(async (tx) => {
      const expense = await tx.expense.delete({ where: { id } });
      // A receipt with no lines left no longer records anything.
      if (expense.receiptId && (await tx.expense.count({ where: { receiptId: expense.receiptId } })) === 0) {
        await tx.receipt.delete({ where: { id: expense.receiptId } });
      }
    });
  }

  response.status(HTTP_NO_CONTENT).end();
});

accountingRouter.get('/summary', async (_request, response) => {
  const monthStart = DateTime.now().setZone(shopZone).startOf('month');
  const nextMonthStart = monthStart.plus({ months: 1 });
  const monthStartDate = new Date(`${monthStart.toISODate()}T00:00:00Z`);
  const nextMonthStartDate = new Date(`${nextMonthStart.toISODate()}T00:00:00Z`);

  const [revenue, incomes, expenses, recentExpenses, recentIncomes, cashDueOrders] = await Promise.all([
    prisma.order.aggregate({
      _sum: { totalNis: true },
      where: {
        paymentStatus: 'approved',
        status: { not: 'cancelled' },
        createdAt: {
          gte: monthStart.toJSDate(),
          lt: nextMonthStart.toJSDate(),
        },
      },
    }),
    prisma.income.aggregate({
      _sum: { amountNis: true },
      where: { receivedOn: { gte: monthStartDate, lt: nextMonthStartDate } },
    }),
    prisma.expense.aggregate({
      _sum: { amountNis: true },
      where: { spentOn: { gte: monthStartDate, lt: nextMonthStartDate } },
    }),
    prisma.expense.findMany({
      orderBy: [{ spentOn: 'desc' }, { createdAt: 'desc' }],
      take: 20,
      include: { receipt: { select: { vendor: true } } },
    }),
    prisma.income.findMany({
      orderBy: [{ receivedOn: 'desc' }, { createdAt: 'desc' }],
      take: 20,
    }),
    prisma.order.findMany({
      where: {
        AND: [ADMIN_VISIBLE_ORDER_WHERE],
        paymentMethod: 'cash',
        paymentStatus: 'awaiting_payment',
        status: { not: 'cancelled' },
      },
      orderBy: [{ selectedFriday: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, contactName: true, selectedFriday: true, totalNis: true },
    }),
  ]);

  const revenueNis =
    Math.round(((revenue._sum.totalNis ?? 0) + (incomes._sum.amountNis?.toNumber() ?? 0)) * 100) /
    100;
  const expensesNis = expenses._sum.amountNis?.toNumber() ?? 0;
  const recentTransactions = [
    ...recentExpenses.map((expense) => ({
      id: expense.id,
      kind: 'expense' as const,
      description: expense.description,
      vendor: expense.receipt?.vendor ?? null,
      amountNis: expense.amountNis.toNumber(),
      date: expense.spentOn.toISOString().slice(0, 10),
      createdAt: expense.createdAt.toISOString(),
    })),
    ...recentIncomes.map((income) => ({
      id: income.id,
      kind: 'income' as const,
      description: income.description,
      vendor: null,
      amountNis: income.amountNis.toNumber(),
      date: income.receivedOn.toISOString().slice(0, 10),
      createdAt: income.createdAt.toISOString(),
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20);

  response.json({
    revenueNis,
    expensesNis,
    netNis: Math.round((revenueNis - expensesNis) * 100) / 100,
    recentTransactions,
    cashDueOrders: cashDueOrders.map((order) => ({
      id: order.id,
      contactName: order.contactName,
      friday: order.selectedFriday.toISOString().slice(0, 10),
      totalNis: order.totalNis,
    })),
  });
});
