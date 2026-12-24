import { DateTime } from 'luxon';
import { env } from '../config/env.js';
import { JERUSALEM_ZONE } from '../domain/scheduling.js';
import { getFulfillmentInfo } from './fulfillment.service.js';
import { sendEmail } from './mail.service.js';
import type { OrderDto } from '../types/order.js';

const FULFILLMENT_TEXT = {
  en: { pickup: 'Pickup', delivery: 'Delivery to' },
  he: { pickup: 'איסוף', delivery: 'משלוח אל' },
} as const;

const HANDOVER_TEXT = {
  en: { pickup: 'pickup', delivery: 'delivery' },
  he: { pickup: 'האיסוף', delivery: 'המשלוח' },
} as const;

function fulfillmentLine(order: OrderDto): string {
  const locale = order.locale;
  const labels = FULFILLMENT_TEXT[locale];
  const delivery = order.fulfillment.delivery;
  if (!delivery) {
    const pickup = getFulfillmentInfo().pickup;
    return [labels.pickup, pickup.address[locale], pickup.hours[locale]].filter(Boolean).join(' · ');
  }
  const apartment = delivery.apartment ? `/${delivery.apartment}` : '';
  return `${labels.delivery} ${delivery.street[locale]} ${delivery.houseNumber}${apartment}`;
}

function formatFriday(order: OrderDto): string {
  return DateTime.fromISO(order.friday.date, { zone: JERUSALEM_ZONE }).setLocale(order.locale).toLocaleString(DateTime.DATE_FULL);
}

function orderValues(order: OrderDto): Record<string, string> {
  const locale = order.locale;
  return {
    name: order.contact.name,
    orderId: order.id,
    friday: formatFriday(order),
    hebrewDate: order.friday.hebrewDate[locale],
    parasha: order.friday.parasha[locale],
    fulfillment: fulfillmentLine(order),
    items: order.items.map((item) => `${item.quantity} × ${item.name[locale]} (${item.fixedSize}) — ₪${item.lineTotalNis}`).join('\n'),
    total: String(order.totalNis),
  };
}

export function sendOrderConfirmation(order: OrderDto): Promise<void> {
  return sendEmail({
    kind: order.paymentMethod === 'cash' ? 'cash-order-confirmation' : 'order-confirmation',
    to: order.contact.email,
    locale: order.locale,
    values: { ...orderValues(order), handover: HANDOVER_TEXT[order.locale][order.fulfillment.method] },
  });
}

// Lets a customer who left before paying come back to the order.
export function sendPaymentPending(order: OrderDto): Promise<void> {
  const cutoff = DateTime.fromISO(order.friday.cutoffAt, { zone: JERUSALEM_ZONE }).setLocale(order.locale);
  return sendEmail({
    kind: 'payment-pending',
    to: order.contact.email,
    locale: order.locale,
    values: {
      ...orderValues(order),
      link: new URL(`/orders/${encodeURIComponent(order.id)}`, env.STOREFRONT_URL).toString(),
      cutoff: cutoff.toLocaleString(DateTime.DATETIME_MED_WITH_WEEKDAY),
    },
  });
}
