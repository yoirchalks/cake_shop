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
- date: the purchase date copied exactly as printed (for example 18/12/26), or null.
- currency: ISO 4217 code such as ILS or USD; use ILS for ₪, ש"ח or NIS; null if unknown.
- total: the final amount paid, or null.
- items: every purchased line.
  quantity is the count or weight if printed, otherwise null. total is the line amount actually charged.
  Include discounts as separate items with a negative total. Do not include subtotal, VAT, change, or payment lines.
Amounts are plain numbers without currency symbols or thousands separators.
Amounts are almost always printed with two decimal places (agorot or cents), and the decimal point is often small, faint, or printed as a comma.
Always keep the decimal point: 8.99 or 8,99 is 8.99, never 899. Write a comma decimal separator as a point.
If a number looks like it has no decimal point but its last two digits would be agorot or cents, put the decimal point before them.
Check that the item totals add up to the receipt total (after discounts); if they do not, re-read the decimal points.`;

export function readReceipt(imageBase64: string): Promise<ScannedReceipt> {
  return readImageWithOllama(prompt, imageBase64, scannedReceiptJsonSchema, parseScannedReceipt);
}
