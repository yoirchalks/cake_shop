import { z } from 'zod';
import { FulfillmentMethod, OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { MAX_NAME_LENGTH, emailSchema, localeSchema, phoneSchema } from './auth.js';

const MAX_QUANTITY = 50;
const MAX_ITEMS = 20;
const MAX_HOUSE_NUMBER = 10;
const MAX_APARTMENT = 20;
const MAX_NOTES = 500;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

const fulfillmentSchema = z.discriminatedUnion('method', [
  z.object({ method: z.literal('pickup') }),
  z.object({
    method: z.literal('delivery'),
    streetId: z.string().min(1),
    houseNumber: z.string().trim().min(1).max(MAX_HOUSE_NUMBER),
    apartment: z.string().trim().max(MAX_APARTMENT).optional(),
    notes: z.string().trim().max(MAX_NOTES).optional(),
  }),
]);

// guestEmail is enforced by resolveOrderCaller when there's no JWT.
export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(MAX_QUANTITY),
        fromFreezer: z.boolean().default(false),
      }),
    )
    .min(1, 'An order needs at least one cake')
    .max(MAX_ITEMS),
  friday: isoDate,
  fulfillment: fulfillmentSchema,
  paymentMethod: z.enum(PaymentMethod).default('paypal'),
  contactName: z.string().trim().min(1).max(MAX_NAME_LENGTH).optional(),
  contactPhone: phoneSchema.optional(),
  guestEmail: emailSchema.optional(),
  locale: localeSchema.optional(),
});

export const updateOrderSchema = z
  .object({
    friday: isoDate.optional(),
    fulfillment: fulfillmentSchema.optional(),
    guestEmail: emailSchema.optional(),
  })
  .refine((input) => input.friday !== undefined || input.fulfillment !== undefined, {
    message: 'Nothing to change',
  });

export const guestEmailBodySchema = z.object({ guestEmail: emailSchema.optional() });

export const createPaypalOrderSchema = guestEmailBodySchema.extend({ expectedTotalNis: z.number().int().min(0) });

export const adminOrderFilterSchema = z.object({
  friday: isoDate.optional(),
  status: z.enum(OrderStatus).optional(),
  paymentStatus: z.enum(PaymentStatus).optional(),
  fulfillmentMethod: z.enum(FulfillmentMethod).optional(),
});

export const updateOrderStatusSchema = z.object({ status: z.enum(OrderStatus) });

export const productionQuerySchema = z.object({ friday: isoDate });

export type FulfillmentInput = z.infer<typeof fulfillmentSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
export type CreatePaypalOrderInput = z.infer<typeof createPaypalOrderSchema>;
export type AdminOrderFilter = z.infer<typeof adminOrderFilterSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
