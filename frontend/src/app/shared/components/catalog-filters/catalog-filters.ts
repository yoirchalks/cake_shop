import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { catalogSizeOptions, FilterableProduct, OTHER_SIZE } from '../../catalog-filter';

@Component({
  selector: 'app-catalog-filters',
  imports: [TranslatePipe],
  templateUrl: './catalog-filters.html',
  styleUrl: './catalog-filters.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogFilters {
  readonly products = input.required<readonly FilterableProduct[]>();
  readonly query = model('');
  readonly size = model('');

  protected readonly otherSize = OTHER_SIZE;
  protected readonly sizeOptions = computed(() => catalogSizeOptions(this.products()));

  protected setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected setSize(event: Event): void {
    this.size.set((event.target as HTMLSelectElement).value);
  }
}
