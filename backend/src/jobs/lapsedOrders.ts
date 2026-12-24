import { cancelLapsedPaypalOrders } from '../services/payments.service.js';

const CHECK_INTERVAL_MS = 15 * 60 * 1000;

async function run(): Promise<void> {
  try {
    const cancelled = await cancelLapsedPaypalOrders();
    if (cancelled) console.log(`Cancelled ${cancelled} PayPal order(s) unpaid at the cutoff`);
  } catch (error) {
    console.error('Cancelling lapsed PayPal orders failed', error);
  }
}

export function startLapsedOrderJob(): void {
  void run();
  setInterval(() => void run(), CHECK_INTERVAL_MS).unref();
}
