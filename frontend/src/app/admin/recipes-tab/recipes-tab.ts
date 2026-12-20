import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AdminCatalogService } from '../admin-catalog.service';
import { RecipeCard } from './recipe-card/recipe-card';

@Component({
  selector: 'app-recipes-tab',
  imports: [TranslatePipe, RecipeCard],
  templateUrl: './recipes-tab.html',
  styleUrls: ['../admin-panel.css', './recipes-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipesTab {
  protected readonly products = inject(AdminCatalogService).products;
}
