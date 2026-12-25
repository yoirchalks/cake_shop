import type { Order, OrderItem, User } from '@prisma/client';
import { dbDateToIso, describeFriday } from '../domain/friday.js';
import { allowedAdminTransitions, isCashDue } from '../domain/orderStatus.js';
import type { AdminOrderDto, OrderDto } from '../types/order.js';

export type OrderWithRelations = Order & { items: OrderItem[]; user: Pick<User, 'email'> | null };

export const ORDER_INCLUDE = { items: true, user: { select: { email: true } } } as const;

export function toOrder(order: OrderWithRelations): OrderDto {
  return {
    id: order.id,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    friday: describeFriday(dbDateToIso(order.selectedFriday)),
    fulfillment: {
      method: order.fulfillmentMethod,
      delivery:
        order.fulfillmentMethod === 'delivery'
          ? {
              street: { en: order.deliveryStreetEn ?? '', he: order.deliveryStreetHe ?? '' },
              houseNumber: order.deliveryHouseNo ?? '',
              apartment: order.deliveryApartment,
              notes: order.deliveryNotes,
            }
          : null,
    },
    contact: {
      name: order.contactName,
      email: order.user?.email ?? order.guestEmail ?? '',
      phone: order.contactPhone,
    },
    locale: order.preferredLocale,
    isGuest: order.userId === null,
    items: order.items.map((item) => ({
      productId: item.productId,
      name: { en: item.nameEn, he: item.nameHe },
      fixedSize: item.fixedSize,
      unitPriceNis: item.unitPriceNis,
      quantity: item.quantity,
      lineTotalNis: item.unitPriceNis * item.quantity,
      fromFreezer: item.fromFreezer,
    })),
    subtotalNis: order.subtotalNis,
    deliveryFeeNis: order.deliveryFeeNis,
    totalNis: order.totalNis,
    paidAt: order.paidAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
  };
}

export function toAdminOrder(order: OrderWithRelations): AdminOrderDto {
  return {
    ...toOrder(order),
    allowedStatusTransitions: allowedAdminTransitions(order.status, order.fulfillmentMethod),
    canMarkPaid: isCashDue(order),
  };
}
