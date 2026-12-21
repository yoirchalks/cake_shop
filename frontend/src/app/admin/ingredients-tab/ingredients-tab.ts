import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AdminCatalogService } from '../admin-catalog.service';

@Component({
  selector: 'app-ingredients-tab',
  imports: [TranslatePipe],
  templateUrl: './ingredients-tab.html',
  styleUrls: ['../admin-panel.css', './ingredients-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IngredientsTab {
  private readonly catalog = inject(AdminCatalogService);

  protected readonly ingredients = this.catalog.usedIngredients;

  protected setDensity(nameEn: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value === '') {
      this.catalog.setDensity(nameEn, null);
      return;
    }

    const gramsPerCup = input.valueAsNumber;
    if (!Number.isFinite(gramsPerCup) || gramsPerCup <= 0) {
      input.value = String(this.catalog.densityOf(nameEn) ?? '');
      return;
    }

    this.catalog.setDensity(nameEn, gramsPerCup);
  }
}
