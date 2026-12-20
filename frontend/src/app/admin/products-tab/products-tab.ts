import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { FileSelector } from '../../shared/components/file-selector/file-selector';
import { AdminCatalogService } from '../admin-catalog.service';

@Component({
  selector: 'app-products-tab',
  imports: [FormsModule, TranslatePipe, FileSelector],
  templateUrl: './products-tab.html',
  styleUrls: ['../admin-panel.css', './products-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsTab {
  protected readonly imageError = signal(false);

  private readonly catalog = inject(AdminCatalogService);

  protected readonly products = this.catalog.products.asReadonly();

  protected productDraft = {
    nameEn: '',
    nameHe: '',
    imageUrl: '',
    size: '',
    price: null as number | null,
  };

  protected onImageSelected(file: File): void {
    this.imageError.set(false);
    this.productDraft.imageUrl = '';

    if (!file.type.startsWith('image/')) {
      this.imageError.set(true);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.productDraft.imageUrl = reader.result;
      } else {
        this.imageError.set(true);
      }
    };
    reader.onerror = () => {
      this.imageError.set(true);
    };
    reader.readAsDataURL(file);
  }

  protected addProduct(): void {
    const { nameEn, nameHe, imageUrl, size, price } = this.productDraft;
    if (
      !nameEn.trim() ||
      !nameHe.trim() ||
      !imageUrl.trim() ||
      !size.trim() ||
      price === null ||
      price < 0
    ) {
      return;
    }

    this.catalog.addProduct({
      nameEn: nameEn.trim(),
      nameHe: nameHe.trim(),
      imageUrl: imageUrl.trim(),
      size: size.trim(),
      price,
    });
    this.productDraft = { nameEn: '', nameHe: '', imageUrl: '', size: '', price: null };
  }
}
