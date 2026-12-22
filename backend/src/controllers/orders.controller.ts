import type { Request, Response } from 'express';
import { HTTP_CREATED, HTTP_OK } from '../constants/http.js';
import { getPrincipal } from '../middleware/auth.js';
import { resolveOrderCaller } from '../utils/orderCaller.js';
import * as ordersService from '../services/orders.service.js';
import * as paymentsService from '../services/payments.service.js';
import type { CreateOrderInput, CreatePaypalOrderInput, UpdateOrderInput } from '../vals/order.js';

type OrderRequest<Body = unknown> = Request<{ id: string }, unknown, Body>;

// GET /api/orders: signed-in customers only.
export async function listMine(request: Request, response: Response): Promise<void> {
  response.status(HTTP_OK).json(await ordersService.listForUser(getPrincipal(request).id));
}

// GET /api/orders/:id?guestEmail=: a guest must repeat the checkout email.
export async function getOne(request: OrderRequest, response: Response): Promise<void> {
  const caller = resolveOrderCaller(request, request.query.guestEmail);
  response.status(HTTP_OK).json(await ordersService.getForCaller(caller, request.params.id));
}

export async function create(request: Request<unknown, unknown, CreateOrderInput>, response: Response): Promise<void> {
  const caller = resolveOrderCaller(request as Request, request.body.guestEmail);
  response.status(HTTP_CREATED).json(await ordersService.create(caller, request.body));
}

export async function update(request: OrderRequest<UpdateOrderInput>, response: Response): Promise<void> {
  const caller = resolveOrderCaller(request, request.body.guestEmail);
  response.status(HTTP_OK).json(await ordersService.update(caller, request.params.id, request.body));
}

export async function cancel(request: OrderRequest<{ guestEmail?: string }>, response: Response): Promise<void> {
  const caller = resolveOrderCaller(request, request.body.guestEmail);
  response.status(HTTP_OK).json(await ordersService.cancel(caller, request.params.id));
}

export async function createPaypalOrder(request: OrderRequest<CreatePaypalOrderInput>, response: Response): Promise<void> {
  const caller = resolveOrderCaller(request, request.body.guestEmail);
  const result = await paymentsService.createPaypalOrder(caller, request.params.id, request.body.expectedTotalNis);
  response.status(HTTP_CREATED).json(result);
}

// Captures on the server, so only PayPal's answer can mark the order paid.
export async function capturePaypalOrder(request: OrderRequest<{ guestEmail?: string }>, response: Response): Promise<void> {
  const caller = resolveOrderCaller(request, request.body.guestEmail);
  response.status(HTTP_OK).json(await paymentsService.capturePaypalOrder(caller, request.params.id));
}
