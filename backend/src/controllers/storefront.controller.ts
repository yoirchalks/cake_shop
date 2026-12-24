import type { Request, Response } from 'express';
import { HTTP_NO_CONTENT, HTTP_OK } from '../constants/http.js';
import { upcomingFridays } from '../domain/friday.js';
import * as deliveryStreetsService from '../services/deliveryStreets.service.js';
import { getFulfillmentInfo } from '../services/fulfillment.service.js';
import { getPaymentConfig as readPaymentConfig } from '../services/payments.service.js';
import { getPrincipal } from '../middleware/auth.js';
import * as panSizesService from '../services/panSizes.service.js';
import * as productsService from '../services/products.service.js';
import * as reviewsService from '../services/reviews.service.js';

export async function listProducts(_request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await productsService.listActive());
}

export async function getProduct(request: Request<{ slug: string }>, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await productsService.getActiveBySlug(request.params.slug));
}

type SlugRequest = Request<{ slug: string }>;

export async function listReviews(request: SlugRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await reviewsService.listForProduct(request.params.slug));
}

export async function getMyReview(request: SlugRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await reviewsService.getMine(request.params.slug, getPrincipal(request).id));
}

export async function saveMyReview(request: SlugRequest, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await reviewsService.saveMine(request.params.slug, getPrincipal(request).id, request.body));
}

export async function deleteMyReview(request: SlugRequest, response: Response): Promise<void> {
  await reviewsService.deleteMine(request.params.slug, getPrincipal(request).id);
  response.status(HTTP_NO_CONTENT).send();
}

export async function listPanSizes(_request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await panSizesService.list());
}

export function listFridays(_request: Request, response: Response): void {
  response.status(HTTP_OK).json(upcomingFridays());
}

export function getFulfillment(_request: Request, response: Response): void {
  response.status(HTTP_OK).json(getFulfillmentInfo());
}

export async function listDeliveryStreets(_request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await deliveryStreetsService.list(false));
}

export function getPaymentConfig(_request: Request, response: Response): void {
  response.status(HTTP_OK).json(readPaymentConfig());
}
