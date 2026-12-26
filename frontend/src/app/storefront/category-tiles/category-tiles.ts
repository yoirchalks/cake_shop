import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../../shared/locale';
import { BilingualPipe } from '../../shared/pipes/bilingual';
import { CatalogShelf } from '../catalog-shelves';

@Component({
  selector: 'app-category-tiles',
  imports: [NgOptimizedImage, RouterLink, TranslatePipe, BilingualPipe],
  templateUrl: './category-tiles.html',
  styleUrl: './category-tiles.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryTiles {
  readonly shelves = input.required<readonly CatalogShelf[]>();

  protected readonly locale = injectLocale();
}
