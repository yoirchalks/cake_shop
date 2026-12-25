import { Router } from 'express';
import * as adminController from '../../controllers/admin.controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireAdmin } from '../../middleware/requireAdmin.js';
import { multipartFieldsOnly, productImagesUpload } from '../../middleware/upload.js';
import { validateBody, validateMultipartPayload } from '../../middleware/validate.js';
import {
  deliveryStreetInputSchema,
  deliveryStreetUpdateSchema,
  ingredientInputSchema,
  ingredientUpdateSchema,
  panSizeInputSchema,
  freezerStockChangeSchema,
  productActiveSchema,
  productImagesSchema,
  productInputSchema,
  productLabelInputSchema,
  productUpdateSchema,
  recipeInputSchema,
} from '../../vals/catalog.js';
import { updateOrderStatusSchema } from '../../vals/order.js';
import { reviewHiddenSchema } from '../../vals/review.js';

const router = Router();
router.use(requireAuth, requireAdmin);

// Multipart: `images` files plus a JSON `payload` field.
router.get('/products', adminController.listProducts);
router.post('/products', productImagesUpload, validateMultipartPayload(productInputSchema), adminController.createProduct);
router.put('/products/:id', multipartFieldsOnly, validateMultipartPayload(productUpdateSchema), adminController.updateProduct);
router.post('/products/:id/images', productImagesUpload, adminController.addProductImages);
router.put('/products/:id/images', validateBody(productImagesSchema), adminController.setProductImages);
router.patch('/products/:id/active', validateBody(productActiveSchema), adminController.setProductActive);
router.patch('/products/:id/freezer', validateBody(freezerStockChangeSchema), adminController.changeFreezerStock);
router.delete('/products/:id', adminController.deleteProduct);
router.get('/products/:id/recipe', adminController.getRecipe);
router.put('/products/:id/recipe', validateBody(recipeInputSchema), adminController.replaceRecipe);

router.get('/categories', adminController.listCategories);
router.post('/categories', validateBody(productLabelInputSchema), adminController.createCategory);
router.get('/tags', adminController.listTags);
router.post('/tags', validateBody(productLabelInputSchema), adminController.createTag);

router.get('/pan-sizes', adminController.listPanSizes);
router.post('/pan-sizes', validateBody(panSizeInputSchema), adminController.createPanSize);
router.delete('/pan-sizes/:id', adminController.deletePanSize);

router.get('/ingredients', adminController.listIngredients);
router.post('/ingredients', validateBody(ingredientInputSchema), adminController.createIngredient);
router.patch('/ingredients/:id', validateBody(ingredientUpdateSchema), adminController.updateIngredient);
router.delete('/ingredients/:id', adminController.deleteIngredient);

router.get('/delivery-streets', adminController.listDeliveryStreets);
router.post('/delivery-streets', validateBody(deliveryStreetInputSchema), adminController.createDeliveryStreet);
router.patch('/delivery-streets/:id', validateBody(deliveryStreetUpdateSchema), adminController.updateDeliveryStreet);

router.get('/orders', adminController.listOrders);
router.get('/orders/:id', adminController.getOrder);
// See ADMIN_ORDER_TRANSITIONS in domain/orderStatus.ts.
router.patch('/orders/:id/status', validateBody(updateOrderStatusSchema), adminController.updateOrderStatus);
router.post('/orders/:id/cash-paid', adminController.markOrderCashPaid);

router.get('/reviews', adminController.listReviews);
router.patch('/reviews/:id/hidden', validateBody(reviewHiddenSchema), adminController.setReviewHidden);
router.delete('/reviews/:id', adminController.deleteReview);

router.get('/production', adminController.getProduction);
router.get('/production.csv', adminController.exportProductionCsv);

export default router;
