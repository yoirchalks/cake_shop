import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { FileSelector } from '../../shared/components/file-selector/file-selector';
import {
  AdminProduct,
  AdminProductsService,
  AllergenSettings,
  LabelKind,
  LabelSettings,
  ProductLabel,
} from './admin-products.service';
import { AllergenEditor } from './allergen-editor/allergen-editor';
import { emptyAllergens, normalizeAllergens } from './allergen-settings';
import { LabelForm } from './label-form/label-form';
import { LabelPicker } from './label-picker/label-picker';
import { PanDiagram } from './pan-diagram/pan-diagram';
import { ValidProductDetails } from './product-details';
import { CatalogProduct, ProductCarousel } from './product-carousel/product-carousel';
import { adminErrorKey } from '../../shared/api-error';
import { OTHER_CATEGORY_ID } from '../../shared/catalog-filter';
import {
  MAX_PRODUCT_IMAGES,
  PRODUCT_IMAGE_TYPES,
  validProductImages,
} from './product-images-rules';
import { findPanSize, PAN_SIZES, panSizeLabel } from '../../shared/pan-sizes';

function emptyLabels(): LabelSettings {
  return { categoryId: OTHER_CATEGORY_ID, tagIds: [] };
}

function emptyDraft() {
  return {
    nameEn: '',
    nameHe: '',
    descriptionEn: '',
    descriptionHe: '',
    price: null as number | null,
  };
}

@Component({
  selector: 'app-products-tab',
  imports: [
    FormsModule,
    TranslatePipe,
    FileSelector,
    PanDiagram,
    ProductCarousel,
    AllergenEditor,
    LabelPicker,
    LabelForm,
  ],
  templateUrl: './products-tab.html',
  styleUrls: ['../admin-panel.css', './products-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsTab {
  private readonly api = inject(AdminProductsService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fileSelector = viewChild.required(FileSelector);

  protected readonly imageTypes = PRODUCT_IMAGE_TYPES;
  protected readonly maxImages = MAX_PRODUCT_IMAGES;
  protected readonly panSizes = PAN_SIZES;
  protected readonly panId = signal(PAN_SIZES[0].id);
  protected readonly selectedPan = computed(
    () => PAN_SIZES.find((pan) => pan.id === this.panId()) ?? PAN_SIZES[0],
  );

  private readonly productList = signal<AdminProduct[]>([]);
  protected readonly products = computed<CatalogProduct[]>(() =>
    this.productList().map((product) => ({
      ...product,
      panId: findPanSize(product.fixedSize)?.id ?? null,
    })),
  );

  protected readonly categories = signal<ProductLabel[]>([]);
  protected readonly tags = signal<ProductLabel[]>([]);

  protected readonly addOpen = signal(false);
  protected readonly allergenSettings = signal(emptyAllergens());
  protected readonly labelSettings = signal(emptyLabels());
  protected readonly noteError = signal(false);
  protected readonly fieldsError = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly imageError = signal(false);
  protected readonly saving = signal(false);
  protected readonly saveErrorKey = signal<string | null>(null);
  protected readonly busyId = signal<string | null>(null);
  protected readonly actionErrorKey = signal<string | null>(null);

  protected draft = emptyDraft();
  private images: File[] = [];

  constructor() {
    this.loadProducts();
  }

  protected loadProducts(): void {
    this.loadLabels('category');
    this.loadLabels('tag');
    this.api
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (products) => {
          this.productList.set(products);
          this.loadFailed.set(false);
        },
        error: () => this.loadFailed.set(true),
      });
  }

  private loadLabels(kind: LabelKind): void {
    this.api
      .listLabels(kind)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (labels) => this.labelsOf(kind).set(labels),
        error: () => this.loadFailed.set(true),
      });
  }

  private labelsOf(kind: LabelKind) {
    return kind === 'category' ? this.categories : this.tags;
  }

  protected labelAdded(kind: LabelKind, label: ProductLabel): void {
    this.labelsOf(kind).update((labels) => [...labels, label]);
  }

  protected panLabel(id: string): string {
    const pan = PAN_SIZES.find((size) => size.id === id);
    return pan ? panSizeLabel(pan) : '';
  }

  protected onAddToggle(event: Event): void {
    this.addOpen.set((event.target as HTMLDetailsElement).open);
  }

  protected setPan(event: Event): void {
    this.panId.set((event.target as HTMLSelectElement).value);
  }

  protected onImagesSelected(files: File[]): void {
    const valid = validProductImages(files);
    this.images = valid ? files : [];
    this.imageError.set(!valid);
  }

  protected addProduct(): void {
    const { price, ...rawFields } = this.draft;
    const fields = { ...rawFields };
    for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
      fields[key] = fields[key].trim();
    }
    const images = this.images;
    const allergens = normalizeAllergens(this.allergenSettings());
    const fieldsMissing =
      Object.values(fields).some((value) => !value) ||
      price === null ||
      !Number.isInteger(price) ||
      price <= 0;
    this.noteError.set(!allergens);
    this.fieldsError.set(fieldsMissing);
    if (!allergens || fieldsMissing || !images.length || this.saving()) {
      this.imageError.set(!images.length);
      return;
    }

    this.saving.set(true);
    this.saveErrorKey.set(null);
    this.api
      .create(
        {
          ...fields,
          ...allergens,
          ...this.labelSettings(),
          fixedSize: panSizeLabel(this.selectedPan()),
          priceNis: price,
        },
        images,
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (product) => {
          this.productList.update((products) => [...products, product]);
          this.draft = emptyDraft();
          this.allergenSettings.set(emptyAllergens());
          this.labelSettings.set(emptyLabels());
          this.images = [];
          this.fileSelector().reset();
          this.addOpen.set(false);
          this.saving.set(false);
        },
        error: (error: unknown) => {
          this.saveErrorKey.set(adminErrorKey(error, 'ADMIN.PRODUCTS.SAVE_ERROR'));
          this.saving.set(false);
        },
      });
  }

  protected toggleActive(product: AdminProduct): void {
    this.runAction(product.id, this.api.setActive(product.id, !product.active), (updated) =>
      this.productList.update((products) =>
        products.map((item) => (item.id === updated.id ? updated : item)),
      ),
    );
  }

  protected toggleFeatured(product: AdminProduct): void {
    this.runAction(
      product.id,
      this.api.update(product.id, { featured: !product.featured }),
      (updated) =>
        this.productList.update((products) =>
          products.map((item) => (item.id === updated.id ? updated : item)),
        ),
    );
  }

  protected saveAllergens({
    product,
    settings,
  }: {
    product: AdminProduct;
    settings: AllergenSettings;
  }): void {
    this.runAction(product.id, this.api.update(product.id, settings), (updated) =>
      this.productList.update((products) =>
        products.map((item) => (item.id === updated.id ? updated : item)),
      ),
    );
  }

  protected saveLabels({
    product,
    settings,
  }: {
    product: AdminProduct;
    settings: LabelSettings;
  }): void {
    this.runAction(product.id, this.api.update(product.id, settings), (updated) =>
      this.productList.update((products) =>
        products.map((item) => (item.id === updated.id ? updated : item)),
      ),
    );
  }

  protected saveDetails({
    product,
    details,
  }: {
    product: AdminProduct;
    details: ValidProductDetails;
  }): void {
    this.runAction(product.id, this.api.update(product.id, details), (updated) =>
      this.replaceProduct(updated),
    );
  }

  protected addImages({ product, files }: { product: AdminProduct; files: File[] }): void {
    this.runAction(product.id, this.api.addImages(product.id, files), (updated) =>
      this.replaceProduct(updated),
    );
  }

  protected setImages({
    product,
    imageUrls,
  }: {
    product: AdminProduct;
    imageUrls: string[];
  }): void {
    this.runAction(product.id, this.api.setImages(product.id, imageUrls), (updated) =>
      this.replaceProduct(updated),
    );
  }

  private replaceProduct(updated: AdminProduct): void {
    this.productList.update((products) =>
      products.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  protected deleteProduct(product: AdminProduct): void {
    const question = this.translate.instant('ADMIN.PRODUCTS.DELETE_CONFIRM', {
      name: product.name.en,
    });
    if (!confirm(question)) {
      return;
    }
    this.runAction(product.id, this.api.remove(product.id), () =>
      this.productList.update((products) => products.filter((item) => item.id !== product.id)),
    );
  }

  private runAction<T>(id: string, request: Observable<T>, onDone: (result: T) => void): void {
    this.busyId.set(id);
    this.actionErrorKey.set(null);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: onDone,
      error: (error: unknown) => {
        this.actionErrorKey.set(adminErrorKey(error, 'ADMIN.PRODUCTS.ACTION_ERROR'));
        this.busyId.set(null);
      },
      complete: () => this.busyId.set(null),
    });
  }
}
