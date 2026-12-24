import * as z from 'zod';

export const scannedReceiptSchema = z.object({
  vendor: z.string().nullable(),
  date: z.string().nullable(),
  currency: z.string().nullable(),
  total: z.number().nullable(),
  items: z.array(
    z.object({
      description: z.string(),
      quantity: z.number().nullable(),
      total: z.number(),
    }),
  ),
});

export type ScannedReceipt = z.infer<typeof scannedReceiptSchema>;

export const scannedReceiptJsonSchema = z.toJSONSchema(scannedReceiptSchema);

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export function parseScannedReceipt(content: string): ScannedReceipt {
  const receipt = scannedReceiptSchema.parse(JSON.parse(content));
  return {
    vendor: receipt.vendor?.trim() || null,
    date: receipt.date ? parseReceiptDate(receipt.date) : null,
    currency: receipt.currency?.trim().toUpperCase() || null,
    total: receipt.total === null ? null : roundToAgorot(receipt.total),
    items: receipt.items
      .map((item) => ({
        description: item.description.trim(),
        quantity: item.quantity,
        total: roundToAgorot(item.total),
      }))
      .filter((item) => item.description.length > 0),
  };
}

export function parseReceiptDate(text: string): string | null {
  const iso = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  const dayFirst = text.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})(?!\d)/);
  let parts: [string, string, string];
  if (iso) {
    parts = [iso[1], iso[2], iso[3]];
  } else if (dayFirst) {
    parts = [dayFirst[3].length === 2 ? `20${dayFirst[3]}` : dayFirst[3], dayFirst[2], dayFirst[1]];
  } else {
    return null;
  }
  const [year, month, day] = parts.map(Number);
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
