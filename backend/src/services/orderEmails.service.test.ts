import { describe, expect, it, vi } from 'vitest';

vi.mock('../config/env.js', () => ({ env: { STOREFRONT_URL: 'https://shop.example.com' } }));
const sendEmail = vi.hoisted(() => vi.fn());
vi.mock('./mail.service.js', () => ({ sendEmail }));

const { sendPaymentPending } = await import('./orderEmails.service.js');

describe('payment pending email', () => {
  it('links to the order and names the Wednesday cutoff in Israel time', async () => {
    sendEmail.mockResolvedValue(undefined);
    await sendPaymentPending({
      id: 'order1',
      paymentMethod: 'paypal',
      locale: 'en',
      contact: { name: 'Dana', email: 'dana@example.com', phone: '050' },
      friday: {
        date: '2026-12-25',
        cutoffAt: '2026-12-23T21:59:59.999Z',
        hebrewDate: { en: '5 Tevet', he: 'ה׳ טבת' },
        parasha: { en: 'Vayigash', he: 'ויגש' },
      },
      fulfillment: { method: 'delivery', delivery: { street: { en: 'HaRav Kook', he: '' }, houseNumber: '1', apartment: null, notes: null } },
      items: [],
      totalNis: 185,
    } as never);

    const job = sendEmail.mock.calls[0][0];
    expect(job).toMatchObject({ kind: 'payment-pending', to: 'dana@example.com', locale: 'en' });
    expect(job.values.link).toBe('https://shop.example.com/orders/order1');
    expect(job.values.cutoff).toContain('11:59 PM');
    expect(job.values.cutoff).toContain('Wed');
  });
});
