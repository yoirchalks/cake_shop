import { Router } from 'express';
import * as ordersController from '../controllers/orders.controller.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { orderLookupRateLimiter, paymentRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { createOrderSchema, createPaypalOrderSchema, guestEmailBodySchema, updateOrderSchema } from '../vals/order.js';

// optionalAuth: without a token, handlers require guestEmail via resolveOrderCaller.
const router = Router();

router.get('/', requireAuth, ordersController.listMine);
router.use(optionalAuth);
router.post('/', validateBody(createOrderSchema), ordersController.create);
router.get('/:id', orderLookupRateLimiter, ordersController.getOne);
router.patch('/:id', orderLookupRateLimiter, validateBody(updateOrderSchema), ordersController.update);
router.post('/:id/cancel', orderLookupRateLimiter, validateBody(guestEmailBodySchema), ordersController.cancel);
router.post('/:id/paypal-order', paymentRateLimiter, validateBody(createPaypalOrderSchema), ordersController.createPaypalOrder);
router.post('/:id/paypal-capture', paymentRateLimiter, validateBody(guestEmailBodySchema), ordersController.capturePaypalOrder);

export default router;
