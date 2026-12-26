import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import {
  CATALOG_SORTS,
  catalogLabelOptions,
  catalogSizeOptions,
  CatalogSort,
  FilterableProduct,
  OTHER_SIZE,
  TAG_MATCHES,
  TagMatch,
} from '../../catalog-filter';
import { injectLocale } from '../../locale';
import { PanSize } from '../../pan-sizes';
import { BilingualPipe } from '../../pipes/bilingual';

@Component({
  selector: 'app-catalog-filters',
  imports: [TranslatePipe, BilingualPipe],
  templateUrl: './catalog-filters.html',
  styleUrl: './catalog-filters.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogFilters {
  readonly products = input.required<readonly FilterableProduct[]>();
  readonly pans = input.required<readonly PanSize[]>();
  // Off where the page has its own search field.
  readonly showSearch = input(true);
  readonly query = model('');
  readonly size = model('');
  readonly category = model('');
  readonly tags = model<readonly string[]>([]);
  readonly tagMatch = model<TagMatch>('all');
  readonly sort = model<CatalogSort>('default');

  protected readonly locale = injectLocale();
  protected readonly otherSize = OTHER_SIZE;
  protected readonly sorts = CATALOG_SORTS;
  protected readonly tagMatches = TAG_MATCHES;
  protected readonly sizeOptions = computed(() => catalogSizeOptions(this.products(), this.pans()));
  protected readonly labelOptions = computed(() =>
    catalogLabelOptions(this.products(), this.locale()),
  );

  protected setQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected setSize(event: Event): void {
    this.size.set((event.target as HTMLSelectElement).value);
  }

  protected setCategory(event: Event): void {
    this.category.set((event.target as HTMLSelectElement).value);
  }

  protected toggleTag(id: string): void {
    this.tags.update((tags) =>
      tags.includes(id) ? tags.filter((tag) => tag !== id) : [...tags, id],
    );
  }

  protected setTagMatch(event: Event): void {
    this.tagMatch.set((event.target as HTMLSelectElement).value as TagMatch);
  }

  protected setSort(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value as CatalogSort);
  }
}
