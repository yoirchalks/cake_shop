import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { loadScript } from '@paypal/paypal-js/sdk-v5';
import { Locale, PaypalConfig } from '../../../shared/models/order';

const PAYPAL_LOCALES: Record<Locale, string> = { en: 'en_US', he: 'he_IL' };

// Renders PayPal's own buttons; card details are entered in PayPal's window, never in this app.
@Component({
  selector: 'app-paypal-buttons',
  templateUrl: './paypal-buttons.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaypalButtons {
  readonly config = input.required<PaypalConfig>();
  readonly locale = input.required<Locale>();
  // Resolves to the PayPal order ID created by the API.
  readonly createOrder = input.required<() => Promise<string>>();
  readonly approve = input.required<() => Promise<void>>();
  readonly loadFailed = output();
  readonly paymentError = output();

  private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');

  constructor() {
    effect((onCleanup) => {
      const element = this.container().nativeElement;
      const config = this.config();
      const locale = PAYPAL_LOCALES[this.locale()];
      let cancelled = false;
      onCleanup(() => {
        cancelled = true;
        element.replaceChildren();
      });
      void this.render(element, config, locale, () => cancelled);
    });
  }

  private async render(
    element: HTMLElement,
    config: PaypalConfig,
    locale: string,
    isCancelled: () => boolean,
  ): Promise<void> {
    try {
      const paypal = await loadScript({
        clientId: config.clientId,
        currency: config.currency,
        intent: 'capture',
        components: 'buttons',
        locale,
      });
      if (isCancelled()) return;
      const buttons = paypal?.Buttons?.({
        createOrder: () => this.createOrder()(),
        onApprove: () => this.approve()(),
        onError: () => this.paymentError.emit(),
      });
      if (!buttons) throw new Error('PayPal buttons are unavailable');
      await buttons.render(element);
    } catch {
      if (!isCancelled()) this.loadFailed.emit();
    }
  }
}
