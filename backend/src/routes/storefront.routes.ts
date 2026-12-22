import { Router } from 'express';
import * as storefrontController from '../controllers/storefront.controller.js';

const router = Router();

router.get('/products', storefrontController.listProducts);
router.get('/products/:slug', storefrontController.getProduct);
router.get('/schedule/fridays', storefrontController.listFridays);
router.get('/fulfillment', storefrontController.getFulfillment);
router.get('/delivery-streets', storefrontController.listDeliveryStreets);
router.get('/payment-config', storefrontController.getPaymentConfig);

export default router;
