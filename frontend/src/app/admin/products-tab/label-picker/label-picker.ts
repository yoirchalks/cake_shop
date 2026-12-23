import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { sortLabels } from '../../../shared/catalog-filter';
import { injectLocale } from '../../../shared/locale';
import { BilingualPipe } from '../../../shared/pipes/bilingual';
import { LabelSettings, ProductLabel } from '../admin-products.service';

@Component({
  selector: 'app-label-picker',
  imports: [TranslatePipe, BilingualPipe],
  templateUrl: './label-picker.html',
  styleUrl: './label-picker.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LabelPicker {
  readonly settings = model.required<LabelSettings>();
  readonly categories = input.required<ProductLabel[]>();
  readonly tags = input.required<ProductLabel[]>();

  protected readonly locale = injectLocale();
  protected readonly sortedCategories = computed(() =>
    sortLabels(this.categories(), this.locale()),
  );
  protected readonly sortedTags = computed(() => sortLabels(this.tags(), this.locale()));

  protected setCategory(event: Event): void {
    const categoryId = (event.target as HTMLSelectElement).value;
    this.settings.update((settings) => ({ ...settings, categoryId }));
  }

  protected toggleTag(tagId: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.settings.update((settings) => ({
      ...settings,
      tagIds: checked ? [...settings.tagIds, tagId] : settings.tagIds.filter((id) => id !== tagId),
    }));
  }
}
