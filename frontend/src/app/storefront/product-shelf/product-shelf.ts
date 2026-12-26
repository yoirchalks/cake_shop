import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Product } from '../../shared/models/order';
import { ProductCard } from '../product-card/product-card';
import { CakeSelection } from '../shop-view';

@Component({
  selector: 'app-product-shelf',
  imports: [RouterLink, TranslatePipe, ProductCard],
  templateUrl: './product-shelf.html',
  styleUrl: './product-shelf.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductShelf {
  readonly heading = input.required<string>();
  readonly products = input.required<readonly Product[]>();
  readonly fromFreezer = input(false);
  // Where "View all" leads; without it the shelf already shows everything.
  readonly viewAll = input<{ link: string; queryParams?: Params } | null>(null);
  readonly opened = output<CakeSelection>();

  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  protected readonly atStart = signal(true);
  protected readonly atEnd = signal(true);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.updateEdges());
      observer.observe(this.track().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  // scrollLeft is negative in right-to-left layouts, hence Math.abs.
  protected updateEdges(): void {
    const { scrollLeft, clientWidth, scrollWidth } = this.track().nativeElement;
    const offset = Math.abs(scrollLeft);
    this.atStart.set(offset <= 1);
    this.atEnd.set(offset + clientWidth >= scrollWidth - 1);
  }

  protected go(step: 1 | -1): void {
    const track = this.track().nativeElement;
    const direction = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
    track.scrollBy({ left: step * direction * track.clientWidth * 0.9 });
  }
}
