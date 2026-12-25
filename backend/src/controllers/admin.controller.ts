import type { Request, Response } from 'express';
import { HTTP_CREATED, HTTP_NO_CONTENT, HTTP_OK } from '../constants/http.js';
import { parseOrThrow } from '../middleware/validate.js';
import * as adminOrdersService from '../services/adminOrders.service.js';
import * as adminProductsService from '../services/adminProducts.service.js';
import * as deliveryStreetsService from '../services/deliveryStreets.service.js';
import * as ingredientsService from '../services/ingredients.service.js';
import * as panSizesService from '../services/panSizes.service.js';
import * as productLabelsService from '../services/productLabels.service.js';
import * as productionService from '../services/production.service.js';
import * as recipesService from '../services/recipes.service.js';
import * as reviewsService from '../services/reviews.service.js';
import { adminOrderFilterSchema, productionQuerySchema } from '../vals/order.js';

type IdRequest = Request<{ id: string }>;

function uploadedFiles(request: Request): Express.Multer.File[] {
  return Array.isArray(request.files) ? request.files : [];
}

export async function listProducts(_request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await adminProductsService.listAll());
}

export async function createProduct(request: Request, response: Response): Promise<void> {
  response.status(HTTP_CREATED).json(await adminProductsService.create(request.body, uploadedFiles(request)));
}

export async function updateProduct(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await adminProductsService.update(request.params.id, request.body));
}

export async function addProductImages(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await adminProductsService.addImages(request.params.id, uploadedFiles(request)));
}

export async function setProductImages(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await adminProductsService.setImages(request.params.id, request.body.imageUrls));
}

export async function setProductActive(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await adminProductsService.setActive(request.params.id, request.body.active));
}

export async function changeFreezerStock(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await adminProductsService.changeFreezerStock(request.params.id, request.body.change));
}

export async function deleteProduct(request: IdRequest, response: Response): Promise<void> {
  await adminProductsService.remove(request.params.id);
  response.status(HTTP_NO_CONTENT).send();
}

export async function listCategories(_request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await productLabelsService.listCategories());
}

export async function createCategory(request: Request, response: Response): Promise<void> {
  response.status(HTTP_CREATED).json(await productLabelsService.createCategory(request.body));
}

export async function listPanSizes(_request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await panSizesService.list());
}

export async function createPanSize(request: Request, response: Response): Promise<void> {
  response.status(HTTP_CREATED).json(await panSizesService.create(request.body));
}

export async function deletePanSize(request: IdRequest, response: Response): Promise<void> {
  await panSizesService.remove(request.params.id);
  response.status(HTTP_NO_CONTENT).send();
}

export async function listTags(_request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await productLabelsService.listTags());
}

export async function createTag(request: Request, response: Response): Promise<void> {
  response.status(HTTP_CREATED).json(await productLabelsService.createTag(request.body));
}

export async function getRecipe(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await recipesService.get(request.params.id));
}

export async function replaceRecipe(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await recipesService.replace(request.params.id, request.body));
}

export async function listIngredients(_request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await ingredientsService.list());
}

export async function createIngredient(request: Request, response: Response): Promise<void> {
  response.status(HTTP_CREATED).json(await ingredientsService.create(request.body));
}

export async function updateIngredient(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await ingredientsService.update(request.params.id, request.body));
}

export async function deleteIngredient(request: IdRequest, response: Response): Promise<void> {
  await ingredientsService.remove(request.params.id);
  response.status(HTTP_NO_CONTENT).send();
}

export async function listDeliveryStreets(_request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await deliveryStreetsService.list(true));
}

export async function createDeliveryStreet(request: Request, response: Response): Promise<void> {
  response.status(HTTP_CREATED).json(await deliveryStreetsService.create(request.body));
}

export async function updateDeliveryStreet(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await deliveryStreetsService.update(request.params.id, request.body));
}

export async function listOrders(request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await adminOrdersService.list(parseOrThrow(adminOrderFilterSchema, request.query)));
}

export async function getOrder(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await adminOrdersService.get(request.params.id));
}

export async function updateOrderStatus(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await adminOrdersService.updateStatus(request.params.id, request.body));
}

export async function markOrderCashPaid(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await adminOrdersService.markCashPaid(request.params.id));
}

export async function getProduction(request: Request, response: Response): Promise<void> {
  const { friday } = parseOrThrow(productionQuerySchema, request.query);
  response.status(HTTP_OK).json(await productionService.getProductionList(friday));
}

export async function exportProductionCsv(request: Request, response: Response): Promise<void> {
  const { friday } = parseOrThrow(productionQuerySchema, request.query);
  const csv = productionService.toCsv(await productionService.getProductionList(friday));
  response
    .status(HTTP_OK)
    .type('text/csv; charset=utf-8')
    .attachment(`ingredients-${friday}.csv`)
    .send(csv);
}

export async function listReviews(_request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await reviewsService.listAll());
}

export async function setReviewHidden(request: IdRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await reviewsService.setHidden(request.params.id, request.body.hidden));
}

export async function deleteReview(request: IdRequest, response: Response): Promise<void> {
  await reviewsService.remove(request.params.id);
  response.status(HTTP_NO_CONTENT).send();
}
