import { Router } from 'express';
import * as adminController from '../../controllers/admin.controller.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireAdmin } from '../../middleware/requireAdmin.js';
import { productImageUpload } from '../../middleware/upload.js';
import { validateBody, validateMultipartPayload } from '../../middleware/validate.js';
import {
  deliveryStreetInputSchema,
  deliveryStreetUpdateSchema,
  ingredientInputSchema,
  ingredientUpdateSchema,
  productActiveSchema,
  productInputSchema,
  productLabelInputSchema,
  productUpdateSchema,
  recipeInputSchema,
} from '../../vals/catalog.js';
import { updateOrderStatusSchema } from '../../vals/order.js';

const router = Router();
router.use(requireAuth, requireAdmin);

// Multipart: an `image` file plus a JSON `payload` field.
router.get('/products', adminController.listProducts);
router.post('/products', productImageUpload, validateMultipartPayload(productInputSchema), adminController.createProduct);
router.put('/products/:id', productImageUpload, validateMultipartPayload(productUpdateSchema), adminController.updateProduct);
router.patch('/products/:id/active', validateBody(productActiveSchema), adminController.setProductActive);
router.delete('/products/:id', adminController.deleteProduct);
router.get('/products/:id/recipe', adminController.getRecipe);
router.put('/products/:id/recipe', validateBody(recipeInputSchema), adminController.replaceRecipe);

router.get('/categories', adminController.listCategories);
router.post('/categories', validateBody(productLabelInputSchema), adminController.createCategory);
router.get('/tags', adminController.listTags);
router.post('/tags', validateBody(productLabelInputSchema), adminController.createTag);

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

router.get('/production', adminController.getProduction);
router.get('/production.csv', adminController.exportProductionCsv);

export default router;
