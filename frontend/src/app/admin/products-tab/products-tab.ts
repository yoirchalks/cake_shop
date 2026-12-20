import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { FileSelector } from '../../shared/components/file-selector/file-selector';

interface Product {
  nameEn: string;
  nameHe: string;
  imageUrl: string;
  size: string;
  price: number;
}

@Component({
  selector: 'app-products-tab',
  imports: [FormsModule, TranslatePipe, FileSelector],
  templateUrl: './products-tab.html',
  styleUrls: ['../admin-panel.css', './products-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsTab {
  protected readonly imageError = signal(false);

  protected readonly products = signal<Product[]>([
    {
      nameEn: 'Chocolate Celebration Cake',
      nameHe: 'עוגת חגיגה שוקולד',
      imageUrl: '/assets/cake-placeholder.svg',
      size: '20 cm',
      price: 185,
    },
    {
      nameEn: 'Vanilla Berry Cake',
      nameHe: 'עוגת וניל ופירות יער',
      imageUrl: '/assets/cake-placeholder.svg',
      size: '20 cm',
      price: 210,
    },
  ]);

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

    this.products.update((products) => [
      ...products,
      {
        nameEn: nameEn.trim(),
        nameHe: nameHe.trim(),
        imageUrl: imageUrl.trim(),
        size: size.trim(),
        price,
      },
    ]);
    this.productDraft = { nameEn: '', nameHe: '', imageUrl: '', size: '', price: null };
  }
}
