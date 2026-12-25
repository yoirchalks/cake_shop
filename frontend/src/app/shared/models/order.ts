import { Allergen } from '../allergens';

export type Locale = 'en' | 'he';

export interface BilingualText {
  en: string;
  he: string;
}

// A product category or tag.
export interface ProductLabel {
  id: string;
  name: BilingualText;
}

export const ORDER_STATUSES = [
  'awaiting_payment',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'completed',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ['awaiting_payment', 'approved', 'failed', 'refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['cash', 'paypal'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
// Offered first and preselected at checkout.
export const PREFERRED_PAYMENT_METHOD: PaymentMethod = 'cash';

export const FULFILLMENT_METHODS = ['delivery', 'pickup'] as const;
export type FulfillmentMethod = (typeof FULFILLMENT_METHODS)[number];

export interface FridayDetails {
  date: string;
  cutoffAt: string;
  hebrewDate: BilingualText;
  parasha: BilingualText;
}

// Shown to customers; the server sets the freezer price it charges.
export const FREEZER_DISCOUNT_PERCENT = 17;

export interface Product {
  id: string;
  slug: string;
  name: BilingualText;
  description: BilingualText;
  allergens: Allergen[];
  allergenNote: BilingualText | null;
  // The cover, which is also imageUrls[0].
  imageUrl: string;
  imageUrls: string[];
  fixedSize: string;
  priceNis: number;
  // Frozen cakes are sold separately from the regular listing, at this price.
  freezerPriceNis: number;
  freezerStock: number;
  featured: boolean;
  category: ProductLabel;
  tags: ProductLabel[];
}

export interface PaypalConfig {
  clientId: string;
  currency: string;
}

// paypal is null until the server has PayPal credentials.
export interface PaymentConfig {
  paypal: PaypalConfig | null;
}

export interface FulfillmentInfo {
  pickup: { available: boolean; address: BilingualText; hours: BilingualText };
  delivery: { area: BilingualText; feeNis: number };
}

export interface DeliveryStreet {
  id: string;
  name: BilingualText;
}

export type FulfillmentInput =
  | { method: 'pickup' }
  | { method: 'delivery'; streetId: string; houseNumber: string; apartment?: string; notes?: string };

export interface OrderItem {
  productId: string | null;
  name: BilingualText;
  fixedSize: string;
  unitPriceNis: number;
  quantity: number;
  lineTotalNis: number;
  fromFreezer: boolean;
}

export interface Order {
  id: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  friday: FridayDetails;
  fulfillment: {
    method: FulfillmentMethod;
    delivery: {
      street: BilingualText;
      houseNumber: string;
      apartment: string | null;
      notes: string | null;
    } | null;
  };
  contact: { name: string; email: string; phone: string };
  locale: Locale;
  isGuest: boolean;
  items: OrderItem[];
  subtotalNis: number;
  deliveryFeeNis: number;
  totalNis: number;
  paidAt: string | null;
  createdAt: string;
}

export interface AdminOrder extends Order {
  allowedStatusTransitions: OrderStatus[];
  canMarkPaid: boolean;
}

export interface CreateOrderInput {
  items: { productId: string; quantity: number; fromFreezer: boolean }[];
  friday: string;
  fulfillment: FulfillmentInput;
  paymentMethod: PaymentMethod;
  contactName: string;
  contactPhone: string;
  guestEmail?: string;
  locale: Locale;
}

export interface UpdateOrderInput {
  friday?: string;
  fulfillment?: FulfillmentInput;
}

export function orderStatusKey(status: OrderStatus): string {
  return `ORDERS.STATUS.${status}`;
}

export function paymentStatusKey(status: PaymentStatus, method: PaymentMethod = 'paypal'): string {
  return method === 'cash' && status === 'awaiting_payment'
    ? 'ORDERS.PAYMENT.cash_due'
    : `ORDERS.PAYMENT.${status}`;
}

export function paymentMethodKey(method: PaymentMethod): string {
  return `ORDERS.PAYMENT_METHOD.${method}`;
}

// A cash order is confirmed when placed and paid by hand at pickup or delivery.
export function isCashDue(order: Order): boolean {
  return (
    order.paymentMethod === 'cash' &&
    order.paymentStatus === 'awaiting_payment' &&
    order.status !== 'cancelled'
  );
}

export function fulfillmentMethodKey(method: FulfillmentMethod): string {
  return `ORDERS.METHOD.${method}`;
}

// Orders are identified by long IDs; a short suffix is enough to tell them apart on screen.
export function shortOrderId(id: string): string {
  return id.slice(-8).toUpperCase();
}
