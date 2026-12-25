import type { FulfillmentMethod, Locale, OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import type { BilingualText } from './common.js';
import type { FridayDetails } from '../domain/friday.js';

export interface OrderItemDto {
  productId: string | null;
  name: BilingualText;
  fixedSize: string;
  unitPriceNis: number;
  quantity: number;
  lineTotalNis: number;
  fromFreezer: boolean;
}

export interface OrderDto {
  id: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  friday: FridayDetails;
  fulfillment: {
    method: FulfillmentMethod;
    delivery: { street: BilingualText; houseNumber: string; apartment: string | null; notes: string | null } | null;
  };
  contact: { name: string; email: string; phone: string };
  locale: Locale;
  isGuest: boolean;
  items: OrderItemDto[];
  subtotalNis: number;
  deliveryFeeNis: number;
  totalNis: number;
  paidAt: string | null;
  createdAt: string;
}

export interface AdminOrderDto extends OrderDto {
  allowedStatusTransitions: OrderStatus[];
  canMarkPaid: boolean;
}
