import type { Request, Response } from 'express';
import { HTTP_OK } from '../constants/http.js';
import { upcomingFridays } from '../domain/friday.js';
import * as deliveryStreetsService from '../services/deliveryStreets.service.js';
import { getFulfillmentInfo } from '../services/fulfillment.service.js';
import { getPaymentConfig as readPaymentConfig } from '../services/payments.service.js';
import * as productsService from '../services/products.service.js';

export async function listProducts(_request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await productsService.listActive());
}

export async function getProduct(request: Request<{ slug: string }>, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await productsService.getActiveBySlug(request.params.slug));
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
