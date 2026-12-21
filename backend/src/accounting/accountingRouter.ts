import express, { Router } from 'express';
import { DateTime } from 'luxon';
import { HTTP_BAD_REQUEST, HTTP_SERVICE_UNAVAILABLE } from '../constants/http.js';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { ApiError } from '../utils/apiError.js';
import { OllamaError } from '../lib/ollama.js';
import { readReceipt } from './ollamaReceiptReader.js';
import { saveReceiptRequestSchema, scanReceiptRequestSchema } from './receiptSchema.js';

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

accountingRouter.get('/summary', async (_request, response) => {
  const monthStart = DateTime.now().setZone(shopZone).startOf('month');
  const nextMonthStart = monthStart.plus({ months: 1 });
  const monthStartDate = new Date(`${monthStart.toISODate()}T00:00:00Z`);
  const nextMonthStartDate = new Date(`${nextMonthStart.toISODate()}T00:00:00Z`);

  const [revenue, expenses, recentExpenses] = await Promise.all([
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
    prisma.expense.aggregate({
      _sum: { amountNis: true },
      where: { spentOn: { gte: monthStartDate, lt: nextMonthStartDate } },
    }),
    prisma.expense.findMany({
      orderBy: [{ spentOn: 'desc' }, { createdAt: 'desc' }],
      take: 20,
      include: { receipt: { select: { vendor: true } } },
    }),
  ]);

  const revenueNis = revenue._sum.totalNis ?? 0;
  const expensesNis = expenses._sum.amountNis?.toNumber() ?? 0;

  response.json({
    revenueNis,
    expensesNis,
    netNis: Math.round((revenueNis - expensesNis) * 100) / 100,
    recentExpenses: recentExpenses.map((expense) => ({
      id: expense.id,
      description: expense.description,
      vendor: expense.receipt?.vendor ?? null,
      quantity: expense.quantity?.toNumber() ?? null,
      amountNis: expense.amountNis.toNumber(),
      spentOn: expense.spentOn.toISOString().slice(0, 10),
    })),
  });
});
