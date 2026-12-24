import { describe, expect, it } from 'vitest';
import {
  parseReceiptAmount,
  parseReceiptDate,
  parseScannedReceipt,
  saveReceiptRequestSchema,
  taxRate,
} from './receiptSchema.js';

describe('parseScannedReceipt', () => {
  it('normalizes a Hebrew receipt from the model', () => {
    const receipt = parseScannedReceipt(
      JSON.stringify({
        vendor: ' שופרסל דיל ',
        date: '2026-12-18',
        currency: 'ils',
        subtotal: null,
        taxes: [{ amount: '7.31', rate: '18%' }],
        total: '₪47.90',
        items: [
          { description: 'קמח לבן 1 ק"ג', quantity: 2, total: '9.80' },
          { description: 'שמנת מתוקה', quantity: null, total: '39,90' },
          { description: 'הנחה', quantity: null, total: '-1.80' },
          { description: '  ', quantity: null, total: '0.00' },
          { description: 'unreadable', quantity: null, total: '—' },
        ],
      }),
    );

    expect(receipt).toEqual({
      vendor: 'שופרסל דיל',
      date: '2026-12-18',
      currency: 'ILS',
      subtotal: null,
      tax: 7.31,
      taxRate: 18,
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
        subtotal: null,
        taxes: [],
        total: null,
        items: [],
      }),
    );

    expect(receipt.date).toBeNull();
  });

  it('reads a US receipt with comma decimals and a month-first date', () => {
    const receipt = parseScannedReceipt(
      JSON.stringify({
        vendor: null,
        date: '11/24/2025',
        currency: 'usd',
        subtotal: '$14,77',
        taxes: [{ amount: '$1,26', rate: null }],
        total: '$16,03',
        items: [{ description: 'Grilled Chicken Sandwich', quantity: null, total: '$8,99' }],
      }),
    );

    expect(receipt.date).toBe('2025-11-24');
    expect(receipt.total).toBe(16.03);
    expect(receipt.tax).toBe(1.26);
    expect(receipt.taxRate).toBe(8.53);
    expect(receipt.items[0].total).toBe(8.99);
  });

  it('rejects output that does not match the schema', () => {
    expect(() => parseScannedReceipt('{"items": "none"}')).toThrow();
    expect(() => parseScannedReceipt('not json')).toThrow();
  });
});

describe('parseReceiptAmount', () => {
  it('reads a point or comma as the decimal separator', () => {
    expect(parseReceiptAmount('$8.99')).toBe(8.99);
    expect(parseReceiptAmount('8,99')).toBe(8.99);
    expect(parseReceiptAmount('12,5')).toBe(12.5);
    expect(parseReceiptAmount('45')).toBe(45);
  });

  it('reads thousands separators', () => {
    expect(parseReceiptAmount('1,234.50')).toBe(1234.5);
    expect(parseReceiptAmount('1.234,50')).toBe(1234.5);
    expect(parseReceiptAmount('1,234')).toBe(1234);
  });

  it('reads negative amounts and rejects text without digits', () => {
    expect(parseReceiptAmount('-1.80')).toBe(-1.8);
    expect(parseReceiptAmount('1.80-')).toBe(-1.8);
    expect(parseReceiptAmount('(1.80)')).toBe(-1.8);
    expect(parseReceiptAmount('n/a')).toBeNull();
  });
});

describe('taxRate', () => {
  it('uses the printed rate of a single tax line', () => {
    expect(taxRate([{ amount: 1.26, rate: 8.5 }], 14.77, 16.03)).toBe(8.5);
  });

  it('divides the printed tax by the subtotal, not by the total less the subtotal', () => {
    expect(taxRate([{ amount: 1.26, rate: null }], 14.77, 19.03)).toBe(8.53);
  });

  it('adds every tax line', () => {
    expect(
      taxRate(
        [
          { amount: 6, rate: 6 },
          { amount: 2, rate: 2 },
        ],
        100,
        108,
      ),
    ).toBe(8);
  });

  it('uses the total less the tax when the tax is included in the prices', () => {
    expect(taxRate([{ amount: 18, rate: null }], null, 118)).toBe(18);
  });

  it('gives no rate without a printed tax or an amount before tax', () => {
    expect(taxRate([], 14.77, 16.03)).toBeNull();
    expect(taxRate([{ amount: 1.26, rate: null }], null, null)).toBeNull();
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

  it('falls back to month-first, or prefers it when asked', () => {
    expect(parseReceiptDate('11/24/2025')).toBe('2025-11-24');
    expect(parseReceiptDate('05/06/2025')).toBe('2025-06-05');
    expect(parseReceiptDate('05/06/2025', true)).toBe('2025-05-06');
  });

  it('rejects impossible dates', () => {
    expect(parseReceiptDate('31/02/26')).toBeNull();
    expect(parseReceiptDate('13/13/26')).toBeNull();
  });
});
