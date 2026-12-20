import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

type AdminTab = 'orders' | 'products' | 'recipes' | 'accounting';

interface Product {
  nameEn: string;
  nameHe: string;
  size: string;
  price: number;
}

interface Recipe {
  product: string;
  ingredient: string;
  quantity: number;
  unit: string;
}

@Component({
  selector: 'app-admin',
  imports: [FormsModule, TranslatePipe],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin {
  protected activeTab: AdminTab = 'orders';

  protected readonly tabs: AdminTab[] = ['orders', 'products', 'recipes', 'accounting'];

  protected readonly orders = [
    {
      id: '1048',
      customer: 'Dana Levi',
      friday: '26 Dec',
      total: 320,
      payment: 'approved',
      status: 'preparing',
    },
    {
      id: '1047',
      customer: 'Maya Cohen',
      friday: '26 Dec',
      total: 185,
      payment: 'approved',
      status: 'confirmed',
    },
    {
      id: '1046',
      customer: 'Noa Katz',
      friday: '26 Dec',
      total: 240,
      payment: 'awaiting',
      status: 'awaiting_payment',
    },
  ];

  protected readonly products: Product[] = [
    { nameEn: 'Chocolate Celebration Cake', nameHe: 'עוגת חגיגה שוקולד', size: '20 cm', price: 185 },
    { nameEn: 'Vanilla Berry Cake', nameHe: 'עוגת וניל ופירות יער', size: '20 cm', price: 210 },
  ];

  protected readonly recipes: Recipe[] = [
    { product: 'Chocolate Celebration Cake', ingredient: 'Flour', quantity: 320, unit: 'g' },
    { product: 'Chocolate Celebration Cake', ingredient: 'Chocolate', quantity: 240, unit: 'g' },
  ];

  protected productDraft = {
    nameEn: '',
    nameHe: '',
    size: '',
    price: null as number | null,
  };

  protected recipeDraft = {
    product: '',
    ingredient: '',
    quantity: null as number | null,
    unit: '',
  };

  protected selectTab(tab: AdminTab): void {
    this.activeTab = tab;
  }

  protected addProduct(): void {
    if (
      !this.productDraft.nameEn.trim() ||
      !this.productDraft.nameHe.trim() ||
      !this.productDraft.size.trim() ||
      this.productDraft.price === null ||
      this.productDraft.price < 0
    ) {
      return;
    }

    this.products.push({
      nameEn: this.productDraft.nameEn.trim(),
      nameHe: this.productDraft.nameHe.trim(),
      size: this.productDraft.size.trim(),
      price: this.productDraft.price,
    });
    this.productDraft = { nameEn: '', nameHe: '', size: '', price: null };
  }

  protected addRecipe(): void {
    if (
      !this.recipeDraft.product.trim() ||
      !this.recipeDraft.ingredient.trim() ||
      !this.recipeDraft.unit.trim() ||
      this.recipeDraft.quantity === null ||
      this.recipeDraft.quantity <= 0
    ) {
      return;
    }

    this.recipes.push({
      product: this.recipeDraft.product.trim(),
      ingredient: this.recipeDraft.ingredient.trim(),
      quantity: this.recipeDraft.quantity,
      unit: this.recipeDraft.unit.trim(),
    });
    this.recipeDraft = { product: '', ingredient: '', quantity: null, unit: '' };
  }
}
