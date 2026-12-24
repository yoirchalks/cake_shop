import * as z from 'zod';

const modelReceiptSchema = z.object({
  vendor: z.string().nullable(),
  date: z.string().nullable(),
  currency: z.string().nullable(),
  subtotal: z.string().nullable(),
  taxes: z.array(z.object({ amount: z.string(), rate: z.string().nullable() })),
  total: z.string().nullable(),
  items: z.array(
    z.object({
      description: z.string(),
      quantity: z.number().nullable(),
      total: z.string(),
    }),
  ),
});

export interface ScannedReceipt {
  vendor: string | null;
  date: string | null;
  currency: string | null;
  subtotal: number | null;
  tax: number | null;
  taxRate: number | null;
  total: number | null;
  items: { description: string; quantity: number | null; total: number }[];
}

export const scannedReceiptJsonSchema = z.toJSONSchema(modelReceiptSchema);

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function parseScannedReceipt(content: string): ScannedReceipt {
  const receipt = modelReceiptSchema.parse(JSON.parse(content));
  const currency = receipt.currency?.trim().toUpperCase() || null;
  const subtotal = receipt.subtotal === null ? null : parseReceiptAmount(receipt.subtotal);
  const total = receipt.total === null ? null : parseReceiptAmount(receipt.total);
  const taxes = receipt.taxes.flatMap((tax) => {
    const amount = parseReceiptAmount(tax.amount);
    return amount === null ? [] : [{ amount, rate: tax.rate === null ? null : parsePercent(tax.rate) }];
  });
  const tax = taxes.length ? roundToAgorot(taxes.reduce((sum, line) => sum + line.amount, 0)) : null;
  return {
    vendor: receipt.vendor?.trim() || null,
    date: receipt.date ? parseReceiptDate(receipt.date, currency === 'USD') : null,
    currency,
    subtotal,
    tax,
    taxRate: taxRate(taxes, subtotal, total),
    total,
    items: receipt.items.flatMap((item) => {
      const description = item.description.trim();
      const total = parseReceiptAmount(item.total);
      return description && total !== null ? [{ description, quantity: item.quantity, total }] : [];
    }),
  };
}

// The model copies amounts as printed, so the decimal separator may be a point or a comma.
// A separator followed by exactly three digits is a thousands separator; otherwise it is decimal.
export function parseReceiptAmount(text: string): number | null {
  const digits = text.replace(/[^\d.,]/g, '');
  if (!/\d/.test(digits)) {
    return null;
  }
  const negative = /[-−]|\(.*\)/.test(text);
  const separatorAt = Math.max(digits.lastIndexOf('.'), digits.lastIndexOf(','));
  const whole = digits.slice(0, Math.max(separatorAt, 0)).replace(/[.,]/g, '');
  const fraction = digits.slice(separatorAt + 1);
  const amount =
    separatorAt === -1
      ? Number(digits)
      : fraction.length === 3
        ? Number(whole + fraction)
        : Number(`${whole || '0'}.${fraction || '0'}`);
  return roundToAgorot(negative ? -amount : amount);
}

function parsePercent(text: string): number | null {
  const match = text.match(/\d+(?:[.,]\d+)?/);
  return match ? Number(match[0].replace(',', '.')) : null;
}

// Prefer the printed rate of a single tax line. Otherwise divide the printed tax by the amount
// before tax: the subtotal, or, when tax is included in the prices, the total less the tax.
export function taxRate(
  taxes: { amount: number; rate: number | null }[],
  subtotal: number | null,
  total: number | null,
): number | null {
  if (taxes.length === 0) {
    return null;
  }
  if (taxes.length === 1 && taxes[0].rate !== null) {
    return taxes[0].rate;
  }
  const tax = taxes.reduce((sum, line) => sum + line.amount, 0);
  const beforeTax = subtotal ?? (total === null ? null : total - tax);
  if (!beforeTax || beforeTax <= 0) {
    return null;
  }
  return Math.round((tax / beforeTax) * 10000) / 100;
}

export function parseReceiptDate(text: string, monthFirst = false): string | null {
  const iso = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  const dayFirst = text.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?!\d)/);
  if (iso) {
    return toIsoDate(iso[1], iso[2], iso[3]);
  }
  if (!dayFirst) {
    return null;
  }
  const [, a, b, yearText] = dayFirst;
  const year = yearText.length === 2 ? `20${yearText}` : yearText;
  const dayFirstDate = toIsoDate(year, b, a);
  const monthFirstDate = toIsoDate(year, a, b);
  return monthFirst ? (monthFirstDate ?? dayFirstDate) : (dayFirstDate ?? monthFirstDate);
}

function toIsoDate(yearText: string, monthText: string, dayText: string): string | null {
  const [year, month, day] = [yearText, monthText, dayText].map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

function roundToAgorot(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export const scanReceiptRequestSchema = z.object({
  imageBase64: z.string().min(1),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
});

const amountNis = z
  .number()
  .finite()
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, {
    message: 'Amount must have at most two decimal places',
  });

export const saveReceiptRequestSchema = z.object({
  vendor: z.string().trim().max(200).nullable(),
  purchasedOn: z.string().regex(isoDate),
  totalNis: amountNis.nullable(),
  items: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(300),
        quantity: z.number().positive().nullable(),
        amountNis,
      }),
    )
    .min(1),
});

export type SaveReceiptRequest = z.infer<typeof saveReceiptRequestSchema>;

export const manualEntryRequestSchema = z.object({
  kind: z.enum(['income', 'expense']),
  description: z.string().trim().min(1).max(300),
  amountNis: amountNis.refine((value) => value > 0, { message: 'Amount must be positive' }),
  date: z.string().regex(isoDate),
});

export const entryUpdateRequestSchema = manualEntryRequestSchema.omit({ kind: true });

export const entryParamsSchema = z.object({
  kind: z.enum(['income', 'expense']),
  id: z.string().min(1),
});
