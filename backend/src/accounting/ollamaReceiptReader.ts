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
Amounts are plain numbers without currency symbols or thousands separators.`;

export class ReceiptReaderError extends Error {}

export async function readReceipt(imageBase64: string): Promise<ScannedReceipt> {
  const baseUrl = process.env.OLLAMA_URL ?? 'http://localhost:11434';
  const model = process.env.OLLAMA_RECEIPT_MODEL ?? 'qwen2.5vl:7b';

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: false,
        format: scannedReceiptJsonSchema,
        options: { temperature: 0 },
        messages: [{ role: 'user', content: prompt, images: [imageBase64] }],
      }),
    });
  } catch (error) {
    throw new ReceiptReaderError(`Ollama is not reachable at ${baseUrl}`, {
      cause: error,
    });
  }

  if (!response.ok) {
    throw new ReceiptReaderError(`Ollama returned ${response.status}: ${await response.text()}`);
  }

  const body = (await response.json()) as { message?: { content?: string } };
  try {
    return parseScannedReceipt(body.message?.content ?? '');
  } catch (error) {
    throw new ReceiptReaderError('Ollama returned an unreadable receipt', {
      cause: error,
    });
  }
}
