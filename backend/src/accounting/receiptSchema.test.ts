import { describe, expect, it } from 'vitest';
import {
  parseReceiptDate,
  parseScannedReceipt,
  saveReceiptRequestSchema,
} from './receiptSchema.js';

describe('parseScannedReceipt', () => {
  it('normalizes a Hebrew receipt from the model', () => {
    const receipt = parseScannedReceipt(
      JSON.stringify({
        vendor: ' שופרסל דיל ',
        date: '2026-12-18',
        currency: 'ils',
        total: 47.899999,
        items: [
          { description: 'קמח לבן 1 ק"ג', quantity: 2, total: 9.8 },
          { description: 'שמנת מתוקה', quantity: null, total: 39.9 },
          { description: 'הנחה', quantity: null, total: -1.8 },
          { description: '  ', quantity: null, total: 0 },
        ],
      }),
    );

    expect(receipt).toEqual({
      vendor: 'שופרסל דיל',
      date: '2026-12-18',
      currency: 'ILS',
      total: 47.9,
      items: [
        { description: 'קמח לבן 1 ק"ג', quantity: 2, total: 9.8 },
        { description: 'שמנת מתוקה', quantity: null, total: 39.9 },
        { description: 'הנחה', quantity: null, total: -1.8 },
      ],
    });
  });

  it('drops a date it cannot read', () => {
    const receipt = parseScannedReceipt(
      JSON.stringify({
        vendor: null,
        date: 'yesterday',
        currency: null,
        total: null,
        items: [],
      }),
    );

    expect(receipt.date).toBeNull();
  });

  it('rejects output that does not match the schema', () => {
    expect(() => parseScannedReceipt('{"items": "none"}')).toThrow();
    expect(() => parseScannedReceipt('not json')).toThrow();
  });
});

describe('saveReceiptRequestSchema', () => {
  const valid = {
    vendor: 'Shufersal',
    purchasedOn: '2026-12-18',
    totalNis: 49.7,
    items: [{ description: 'Butter', quantity: 1, amountNis: 12.34 }],
  };

  it('accepts amounts in agorot precision', () => {
    expect(saveReceiptRequestSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects fractions of an agora, empty selections, and bad dates', () => {
    expect(
      saveReceiptRequestSchema.safeParse({
        ...valid,
        items: [{ description: 'Butter', quantity: 1, amountNis: 12.345 }],
      }).success,
    ).toBe(false);
    expect(saveReceiptRequestSchema.safeParse({ ...valid, items: [] }).success).toBe(false);
    expect(
      saveReceiptRequestSchema.safeParse({
        ...valid,
        purchasedOn: '18/12/2026',
      }).success,
    ).toBe(false);
  });
});

describe('parseReceiptDate', () => {
  it('reads Israeli day-first and ISO dates', () => {
    expect(parseReceiptDate('18/12/26 10:42')).toBe('2026-12-18');
    expect(parseReceiptDate('3.1.2027')).toBe('2027-01-03');
    expect(parseReceiptDate('2026-12-18')).toBe('2026-12-18');
  });

  it('rejects impossible dates', () => {
    expect(parseReceiptDate('31/02/26')).toBeNull();
    expect(parseReceiptDate('13/13/26')).toBeNull();
  });
});
