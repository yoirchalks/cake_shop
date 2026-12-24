import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-image-gallery',
  imports: [NgOptimizedImage, TranslatePipe],
  templateUrl: './image-gallery.html',
  styleUrl: './image-gallery.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageGallery {
  readonly images = input.required<string[]>();
  readonly name = input.required<string>();

  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  protected readonly index = signal(0);
  protected readonly count = computed(() => this.images().length);

  protected go(step: number): void {
    this.show((this.index() + step + this.count()) % this.count());
  }

  protected show(index: number): void {
    const slide = this.track().nativeElement.children.item(index);
    slide?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
  }

  // scrollLeft is negative in right-to-left layouts, hence Math.abs.
  protected onScroll(): void {
    const track = this.track().nativeElement;
    this.index.set(Math.round(Math.abs(track.scrollLeft) / track.clientWidth));
  }

  // Arrow keys follow the reading direction, so in Hebrew the left arrow moves forward.
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    const rtl = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl';
    event.preventDefault();
    this.go((event.key === 'ArrowRight') !== rtl ? 1 : -1);
  }
}
