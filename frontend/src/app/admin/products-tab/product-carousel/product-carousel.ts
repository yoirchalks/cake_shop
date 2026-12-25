import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { allergenKey } from '../../../shared/allergens';
import { injectLocale } from '../../../shared/locale';
import { BilingualPipe } from '../../../shared/pipes/bilingual';
import {
  AdminProduct,
  AllergenSettings,
  LabelSettings,
  ProductLabel,
} from '../admin-products.service';
import { AllergenEditor } from '../allergen-editor/allergen-editor';
import { DetailsEditor } from '../details-editor/details-editor';
import { emptyAllergens, normalizeAllergens } from '../allergen-settings';
import {
  CatalogSort,
  matchesCatalogFilters,
  sortCatalog,
  TagMatch,
} from '../../../shared/catalog-filter';
import { CatalogFilters } from '../../../shared/components/catalog-filters/catalog-filters';
import { FREEZER_DISCOUNT_PERCENT } from '../../../shared/models/order';
import { PanSize } from '../../../shared/pan-sizes';
import { LabelPicker } from '../label-picker/label-picker';
import { ProductImages } from '../product-images/product-images';
import {
  normalizeDetails,
  ProductDetails,
  productDetails,
  ValidProductDetails,
} from '../product-details';

const MAX_FREEZER_CHANGE = 1000;

export interface CatalogProduct extends AdminProduct {
  pan: PanSize | null;
}

export type StatusFilter = 'all' | 'active' | 'inactive';

@Component({
  selector: 'app-product-carousel',
  imports: [
    TranslatePipe,
    BilingualPipe,
    AllergenEditor,
    DetailsEditor,
    CatalogFilters,
    LabelPicker,
    ProductImages,
  ],
  templateUrl: './product-carousel.html',
  styleUrls: ['../../admin-panel.css', './product-carousel.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCarousel {
  readonly products = input.required<CatalogProduct[]>();
  readonly busyId = input<string | null>(null);
  readonly categories = input.required<ProductLabel[]>();
  readonly tags = input.required<ProductLabel[]>();
  readonly pans = input.required<readonly PanSize[]>();

  readonly toggleActive = output<AdminProduct>();
  readonly toggleFeatured = output<AdminProduct>();
  readonly changeFreezerStock = output<{ product: AdminProduct; change: number }>();
  readonly remove = output<AdminProduct>();
  readonly saveAllergens = output<{ product: AdminProduct; settings: AllergenSettings }>();
  readonly saveLabels = output<{ product: AdminProduct; settings: LabelSettings }>();
  readonly addImages = output<{ product: AdminProduct; files: File[] }>();
  readonly setImages = output<{ product: AdminProduct; imageUrls: string[] }>();
  readonly saveDetails = output<{ product: AdminProduct; details: ValidProductDetails }>();

  protected readonly allergenKey = allergenKey;
  protected readonly freezerPercent = FREEZER_DISCOUNT_PERCENT;
  protected readonly maxFreezerChange = MAX_FREEZER_CHANGE;
  protected readonly freezerAmount = signal<number | null>(1);
  protected readonly validFreezerAmount = computed(() => {
    const amount = this.freezerAmount();
    return amount !== null && Number.isInteger(amount) && amount >= 1 && amount <= MAX_FREEZER_CHANGE;
  });
  protected readonly editingId = signal<string | null>(null);
  protected readonly allergenDraft = signal<AllergenSettings>(emptyAllergens());
  protected readonly noteError = signal(false);
  protected readonly labelEditingId = signal<string | null>(null);
  protected readonly labelDraft = signal<LabelSettings>({ categoryId: '', tagIds: [] });
  protected readonly detailsEditingId = signal<string | null>(null);
  protected readonly detailsDraft = signal<ProductDetails>({
    nameEn: '',
    nameHe: '',
    descriptionEn: '',
    descriptionHe: '',
    fixedSize: '',
    priceNis: null,
  });
  protected readonly detailsError = signal(false);
  protected readonly locale = injectLocale();
  protected readonly query = signal('');
  protected readonly status = signal<StatusFilter>('all');
  protected readonly size = signal('');
  protected readonly category = signal('');
  protected readonly tagFilter = signal<readonly string[]>([]);
  protected readonly tagMatch = signal<TagMatch>('all');
  protected readonly sort = signal<CatalogSort>('default');
  private readonly index = signal(0);

  protected readonly filtered = computed(() => {
    const status = this.status();
    const filters = {
      query: this.query(),
      size: this.size(),
      category: this.category(),
      tags: this.tagFilter(),
      tagMatch: this.tagMatch(),
    };
    const pans = this.pans();
    const matches = this.products().filter(
      (product) =>
        (status === 'all' || product.active === (status === 'active')) &&
        matchesCatalogFilters(product, filters, pans),
    );
    return sortCatalog(matches, this.sort(), this.locale());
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

  protected setQuery(query: string): void {
    this.query.set(query);
    this.index.set(0);
  }

  protected setStatus(event: Event): void {
    this.status.set((event.target as HTMLSelectElement).value as StatusFilter);
    this.index.set(0);
  }

  protected setSize(size: string): void {
    this.size.set(size);
    this.index.set(0);
  }

  protected setCategory(category: string): void {
    this.category.set(category);
    this.index.set(0);
  }

  protected setTagFilter(tags: readonly string[]): void {
    this.tagFilter.set(tags);
    this.index.set(0);
  }

  protected setTagMatch(tagMatch: TagMatch): void {
    this.tagMatch.set(tagMatch);
    this.index.set(0);
  }

  protected setSort(sort: CatalogSort): void {
    this.sort.set(sort);
    this.index.set(0);
  }

  protected startEdit(product: AdminProduct): void {
    this.allergenDraft.set({
      allergenOverride: product.allergenOverride,
      overrideAllergens: product.overrideAllergens,
      allergenNoteEn: product.allergenNote?.en ?? null,
      allergenNoteHe: product.allergenNote?.he ?? null,
    });
    this.noteError.set(false);
    this.labelEditingId.set(null);
    this.detailsEditingId.set(null);
    this.editingId.set(product.id);
  }

  protected startLabelEdit(product: AdminProduct): void {
    this.labelDraft.set({
      categoryId: product.category.id,
      tagIds: product.tags.map((tag) => tag.id),
    });
    this.editingId.set(null);
    this.detailsEditingId.set(null);
    this.labelEditingId.set(product.id);
  }

  protected startDetailsEdit(product: AdminProduct): void {
    this.detailsDraft.set(productDetails(product));
    this.detailsError.set(false);
    this.editingId.set(null);
    this.labelEditingId.set(null);
    this.detailsEditingId.set(product.id);
  }

  protected cancelDetailsEdit(): void {
    this.detailsEditingId.set(null);
  }

  protected saveDetailsEdit(product: AdminProduct): void {
    const details = normalizeDetails(this.detailsDraft());
    this.detailsError.set(!details);
    if (details) {
      this.saveDetails.emit({ product, details });
      this.detailsEditingId.set(null);
    }
  }

  protected cancelLabelEdit(): void {
    this.labelEditingId.set(null);
  }

  protected saveLabelEdit(product: AdminProduct): void {
    this.saveLabels.emit({ product, settings: this.labelDraft() });
    this.labelEditingId.set(null);
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected saveEdit(product: AdminProduct): void {
    const settings = normalizeAllergens(this.allergenDraft());
    this.noteError.set(!settings);
    if (settings) {
      this.saveAllergens.emit({ product, settings });
      this.editingId.set(null);
    }
  }

  protected go(step: number): void {
    this.editingId.set(null);
    this.labelEditingId.set(null);
    this.detailsEditingId.set(null);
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

  protected setFreezerAmount(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.freezerAmount.set(input.value === '' ? null : input.valueAsNumber);
  }

  protected changeFreezer(product: AdminProduct, direction: 1 | -1): void {
    const amount = this.freezerAmount();
    if (amount === null || !this.validFreezerAmount()) return;
    this.changeFreezerStock.emit({ product, change: direction * amount });
  }
}
