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
    date: receipt.date && isoDate.test(receipt.date) ? receipt.date : null,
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
