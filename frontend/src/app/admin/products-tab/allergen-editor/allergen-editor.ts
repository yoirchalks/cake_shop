import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Allergen, allergenKey, ALLERGENS } from '../../../shared/allergens';
import { AllergenSettings } from '../admin-products.service';

@Component({
  selector: 'app-allergen-editor',
  imports: [TranslatePipe],
  templateUrl: './allergen-editor.html',
  styleUrl: './allergen-editor.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AllergenEditor {
  readonly settings = model.required<AllergenSettings>();
  readonly deduced = input<Allergen[]>([]);

  protected readonly allergens = ALLERGENS;
  protected readonly allergenKey = allergenKey;

  // Starts the override from the recipe's list so the admin only adjusts it.
  protected setOverride(event: Event): void {
    const allergenOverride = (event.target as HTMLInputElement).checked;
    this.settings.update((settings) => ({
      ...settings,
      allergenOverride,
      overrideAllergens: allergenOverride ? [...this.deduced()] : [],
    }));
  }

  protected toggleAllergen(allergen: Allergen, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.settings.update((settings) => ({
      ...settings,
      overrideAllergens: ALLERGENS.filter((item) =>
        item === allergen ? checked : settings.overrideAllergens.includes(item),
      ),
    }));
  }

  protected setNote(field: 'allergenNoteEn' | 'allergenNoteHe', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.settings.update((settings) => ({ ...settings, [field]: value }));
  }
}
