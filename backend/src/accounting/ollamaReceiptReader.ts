import { readImageWithOllama } from '../lib/ollama.js';
import {
  parseScannedReceipt,
  scannedReceiptJsonSchema,
  type ScannedReceipt,
} from './receiptSchema.js';

const prompt = `You read photographed or scanned store receipts written in Hebrew or English.
Extract what was paid and reply with JSON only.
Copy all text exactly as printed, in its original language and script. Never translate and never use Chinese or any other script.
- vendor: the store or business name as printed, or null.
- date: the purchase date copied exactly as printed (for example 18/12/26 or 11/24/2025), or null.
- currency: ISO 4217 code such as ILS or USD; use ILS for ₪, ש"ח or NIS; null if unknown.
- subtotal: the amount before tax, copied exactly as printed, or null if no such line is printed.
- taxes: every tax line (tax, sales tax, VAT, מע"מ), copied exactly as printed. amount is the tax charged; rate is its percentage if printed (for example 18%), otherwise null.
  Do not work out tax from other amounts; use an empty list if no tax line is printed.
- total: the final amount paid, copied exactly as printed, or null.
- items: every purchased line.
  quantity is the count or weight if printed, otherwise null. total is the line amount actually charged, copied exactly as printed.
  Include discounts as separate items, keeping the minus sign as printed. Do not include subtotal, tax, change, or payment lines.
Copy amounts character for character, including the decimal point or comma: $8,99 stays "$8,99" and 12.50 stays "12.50". Never drop or move a separator.
Copy dates in the printed order; do not reorder day and month.`;

export function readReceipt(imageBase64: string): Promise<ScannedReceipt> {
  return readImageWithOllama(prompt, imageBase64, scannedReceiptJsonSchema, parseScannedReceipt);
}
