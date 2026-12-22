import { Client, Environment, OrdersController, PaymentsController } from '@paypal/paypal-server-sdk';
import { env } from '../config/env.js';

const client = new Client({
  clientCredentialsAuthCredentials: {
    oAuthClientId: env.PAYPAL_CLIENT_ID,
    oAuthClientSecret: env.PAYPAL_CLIENT_SECRET,
  },
  environment: env.PAYPAL_ENVIRONMENT === 'live' ? Environment.Production : Environment.Sandbox,
});

export const paypalOrders = new OrdersController(client);
export const paypalPayments = new PaymentsController(client);

export function isPaypalConfigured(): boolean {
  return Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET);
}
