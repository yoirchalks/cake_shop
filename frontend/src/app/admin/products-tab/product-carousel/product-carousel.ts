import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AdminProduct } from '../admin-products.service';
import { PAN_SIZES } from '../pan-sizes';

export interface CatalogProduct extends AdminProduct {
  panId: string | null;
}

export type StatusFilter = 'all' | 'active' | 'inactive';

// Size filter value for products whose size is not one of the known pans.
export const OTHER_SIZE = 'other';

@Component({
  selector: 'app-product-carousel',
  imports: [TranslatePipe],
  templateUrl: './product-carousel.html',
  styleUrl: './product-carousel.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCarousel {
  readonly products = input.required<CatalogProduct[]>();
  readonly busyId = input<string | null>(null);

  readonly toggleActive = output<AdminProduct>();
  readonly remove = output<AdminProduct>();

  protected readonly otherSize = OTHER_SIZE;
  protected readonly query = signal('');
  protected readonly status = signal<StatusFilter>('all');
  protected readonly size = signal('');
  private readonly index = signal(0);

  protected readonly sizeOptions = computed(() => {
    const used = new Set(this.products().map((product) => product.panId));
    return {
      pans: PAN_SIZES.filter((pan) => used.has(pan.id)).map((pan) => pan.id),
      hasOther: used.has(null),
    };
  });

  protected readonly filtered = computed(() => {
    const query = this.query().trim().toLocaleLowerCase();
    const status = this.status();
    const size = this.size();
    return this.products().filter(
      (product) =>
        (status === 'all' || product.active === (status === 'active')) &&
        (!size || (product.panId ?? OTHER_SIZE) === size) &&
        (!query ||
          [product.name.en, product.name.he, product.fixedSize].some((text) =>
            text.toLocaleLowerCase().includes(query),
          )),
    );
  });

  protected readonly view = computed(() => {
    const items = this.filtered();
    const count = items.length;
    if (!count) {
      return null;
    }
    const position = Math.min(this.index(), count - 1);
    const at = (offset: number) => items[(position + offset + count) % count];
    return {
      count,
      position: position + 1,
      current: at(0),
      previous: count > 2 ? at(-1) : null,
      next: count > 1 ? at(1) : null,
    };
  });

  protected setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.index.set(0);
  }

  protected setStatus(event: Event): void {
    this.status.set((event.target as HTMLSelectElement).value as StatusFilter);
    this.index.set(0);
  }

  protected setSize(event: Event): void {
    this.size.set((event.target as HTMLSelectElement).value);
    this.index.set(0);
  }

  protected go(step: number): void {
    const count = this.filtered().length;
    if (count) {
      const position = Math.min(this.index(), count - 1);
      this.index.set((position + step + count) % count);
    }
  }

  // Arrow keys follow the reading direction, so in Hebrew the left arrow moves forward.
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl';
    const forward = (event.key === 'ArrowRight') !== rtl;
    event.preventDefault();
    this.go(forward ? 1 : -1);
  }
}
