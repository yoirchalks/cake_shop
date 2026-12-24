import { Router } from 'express';
import * as storefrontController from '../controllers/storefront.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { reviewRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { reviewInputSchema } from '../vals/review.js';

const router = Router();

router.get('/products', storefrontController.listProducts);
router.get('/products/:slug', storefrontController.getProduct);
router.get('/products/:slug/reviews', storefrontController.listReviews);
router.get('/products/:slug/reviews/mine', requireAuth, storefrontController.getMyReview);
router.put(
  '/products/:slug/reviews/mine',
  requireAuth,
  reviewRateLimiter,
  validateBody(reviewInputSchema),
  storefrontController.saveMyReview,
);
router.delete('/products/:slug/reviews/mine', requireAuth, reviewRateLimiter, storefrontController.deleteMyReview);
router.get('/pan-sizes', storefrontController.listPanSizes);
router.get('/schedule/fridays', storefrontController.listFridays);
router.get('/fulfillment', storefrontController.getFulfillment);
router.get('/delivery-streets', storefrontController.listDeliveryStreets);
router.get('/payment-config', storefrontController.getPaymentConfig);

export default router;
