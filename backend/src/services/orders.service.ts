import type { FulfillmentMethod, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { HTTP_BAD_REQUEST, HTTP_CONFLICT, HTTP_NOT_FOUND, HTTP_SERVICE_UNAVAILABLE } from '../constants/http.js';
import { dbDateToIso, fridayToDbDate, isFridayStillOpen, isOrderableFriday } from '../domain/friday.js';
import { FRIDAY_CHANGEABLE_STATUSES, canChangeFulfillment } from '../domain/orderStatus.js';
import { computeOrderTotals, freezerPriceNis } from '../domain/pricing.js';
import { ApiError } from '../utils/apiError.js';
import { ORDER_INCLUDE, toOrder, type OrderWithRelations } from '../utils/orderMappers.js';
import { ownsOrder, type OrderCaller } from '../utils/orderCaller.js';
import { takeFromFreezer } from './freezer.service.js';
import { isPickupConfigured } from './fulfillment.service.js';
import { sendOrderConfirmation, sendPaymentPending } from './orderEmails.service.js';
import type { OrderDto } from '../types/order.js';
import type { CreateOrderInput, FulfillmentInput, UpdateOrderInput } from '../vals/order.js';

type DeliveryFields = Pick<
  Prisma.OrderUncheckedCreateInput,
  'fulfillmentMethod' | 'deliveryStreetId' | 'deliveryStreetEn' | 'deliveryStreetHe' | 'deliveryHouseNo' | 'deliveryApartment' | 'deliveryNotes'
>;

function notFound(): ApiError {
  // Same 404 whether missing or someone else's, so order IDs can't be probed.
  return new ApiError(HTTP_NOT_FOUND, 'NOT_FOUND', 'Order not found');
}

function fridayUnavailable(): ApiError {
  return new ApiError(HTTP_CONFLICT, 'FRIDAY_UNAVAILABLE', 'Orders for that Friday are closed or not yet open');
}

function orderLocked(): ApiError {
  return new ApiError(HTTP_CONFLICT, 'ORDER_LOCKED', 'This order can no longer be changed');
}

async function resolveFulfillment(fulfillment: FulfillmentInput): Promise<DeliveryFields> {
  if (fulfillment.method === 'pickup') {
    if (!isPickupConfigured()) {
      throw new ApiError(HTTP_SERVICE_UNAVAILABLE, 'PICKUP_UNAVAILABLE', 'Pickup is not available yet');
    }
    return {
      fulfillmentMethod: 'pickup',
      deliveryStreetId: null,
      deliveryStreetEn: null,
      deliveryStreetHe: null,
      deliveryHouseNo: null,
      deliveryApartment: null,
      deliveryNotes: null,
    };
  }

  // Only streets on the admin-managed Gilo list are deliverable.
  const street = await prisma.deliveryStreet.findFirst({ where: { id: fulfillment.streetId, active: true } });
  if (!street) {
    throw new ApiError(HTTP_BAD_REQUEST, 'OUTSIDE_DELIVERY_AREA', 'Delivery is available only in Gilo');
  }
  return {
    fulfillmentMethod: 'delivery',
    deliveryStreetId: street.id,
    deliveryStreetEn: street.nameEn,
    deliveryStreetHe: street.nameHe,
    deliveryHouseNo: fulfillment.houseNumber,
    deliveryApartment: fulfillment.apartment || null,
    deliveryNotes: fulfillment.notes || null,
  };
}

// Frozen and freshly baked copies of a cake stay separate lines: they differ in price and stock.
function mergeItems(items: CreateOrderInput['items']): CreateOrderInput['items'] {
  const merged = new Map<string, CreateOrderInput['items'][number]>();
  for (const item of items) {
    const key = `${item.productId}:${item.fromFreezer}`;
    const existing = merged.get(key);
    merged.set(key, { ...item, quantity: (existing?.quantity ?? 0) + item.quantity });
  }
  return [...merged.values()];
}

async function loadOwned(caller: OrderCaller, orderId: string): Promise<OrderWithRelations> {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: ORDER_INCLUDE });
  if (!order || !ownsOrder(order, caller)) throw notFound();
  return order;
}

export async function create(caller: OrderCaller, input: CreateOrderInput, now = new Date()): Promise<OrderDto> {
  if (!isOrderableFriday(input.friday, now)) throw fridayUnavailable();

  const user = caller.userId ? await prisma.user.findUniqueOrThrow({ where: { id: caller.userId } }) : null;
  const contactName = input.contactName ?? user?.fullName;
  const contactPhone = input.contactPhone ?? user?.phone;
  if (!contactName || !contactPhone) {
    throw new ApiError(HTTP_BAD_REQUEST, 'VALIDATION_ERROR', 'Contact name and phone are required');
  }

  const items = mergeItems(input.items);
  const productIds = new Set(items.map((item) => item.productId));
  const products = await prisma.cakeProduct.findMany({ where: { id: { in: [...productIds] }, active: true } });
  if (products.length !== productIds.size) {
    throw new ApiError(HTTP_BAD_REQUEST, 'PRODUCT_NOT_FOUND', 'One or more cakes are unavailable');
  }
  const productsById = new Map(products.map((product) => [product.id, product]));

  // Snapshot per line so history is stable if the product later changes.
  const lines = items.map((item) => {
    const product = productsById.get(item.productId)!;
    return {
      productId: product.id,
      nameEn: product.nameEn,
      nameHe: product.nameHe,
      fixedSize: product.fixedSize,
      unitPriceNis: item.fromFreezer ? freezerPriceNis(product.priceNis) : product.priceNis,
      quantity: item.quantity,
      fromFreezer: item.fromFreezer,
    };
  });
  const fulfillment = await resolveFulfillment(input.fulfillment);
  const totals = computeOrderTotals(lines, fulfillment.fulfillmentMethod as FulfillmentMethod, env.DELIVERY_FEE_NIS);

  const order = await prisma.$transaction(async (tx) => {
    for (const line of lines) {
      if (line.fromFreezer) await takeFromFreezer(tx, line.productId, line.quantity);
    }
    return tx.order.create({
    data: {
      userId: caller.userId,
      guestEmail: caller.guestEmail,
      contactName,
      contactPhone,
      preferredLocale: input.locale ?? user?.locale ?? 'en',
      selectedFriday: fridayToDbDate(input.friday),
      ...fulfillment,
      ...totals,
      paymentMethod: input.paymentMethod,
      // Cash is collected at handover, so the order goes ahead without waiting for it.
      status: input.paymentMethod === 'cash' ? 'confirmed' : 'awaiting_payment',
      items: { create: lines },
    },
    include: ORDER_INCLUDE,
    });
  });
  const result = toOrder(order);
  const send = result.paymentMethod === 'cash' ? sendOrderConfirmation : sendPaymentPending;
  // The order is already placed; a mail failure must not turn it into an error.
  await send(result).catch((error: unknown) => console.error('Order email failed', error));
  return result;
}

export async function listForUser(userId: string): Promise<OrderDto[]> {
  const orders = await prisma.order.findMany({
    where: { userId },
    include: ORDER_INCLUDE,
    orderBy: { createdAt: 'desc' },
  });
  return orders.map(toOrder);
}

export async function getForCaller(caller: OrderCaller, orderId: string): Promise<OrderDto> {
  return toOrder(await loadOwned(caller, orderId));
}

export async function update(caller: OrderCaller, orderId: string, input: UpdateOrderInput, now = new Date()): Promise<OrderDto> {
  const order = await loadOwned(caller, orderId);
  // Changes after the current Friday's cutoff are refused, like new orders.
  if (!isFridayStillOpen(dbDateToIso(order.selectedFriday), now)) throw orderLocked();

  const data: Prisma.OrderUncheckedUpdateManyInput = {};
  if (input.friday !== undefined) {
    if (!FRIDAY_CHANGEABLE_STATUSES.includes(order.status)) throw orderLocked();
    if (!isOrderableFriday(input.friday, now)) throw fridayUnavailable();
    data.selectedFriday = fridayToDbDate(input.friday);
  }
  if (input.fulfillment !== undefined) {
    if (!canChangeFulfillment(order)) throw orderLocked();
    const fulfillment = await resolveFulfillment(input.fulfillment);
    Object.assign(data, fulfillment, computeOrderTotals(order.items, input.fulfillment.method, env.DELIVERY_FEE_NIS));
    // A PayPal order opened for the old total must not be capturable for this one.
    data.paypalOrderId = null;
  }

  // Conditional on the state we checked, so a concurrent payment can't slip in between.
  const updated = await prisma.order.updateMany({
    where: { id: order.id, status: order.status, paymentStatus: order.paymentStatus },
    data,
  });
  if (updated.count !== 1) throw orderLocked();
  return getForCaller(caller, orderId);
}
