import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { MAX_RATING } from '../../models/review';

@Component({
  selector: 'app-star-rating',
  imports: [TranslatePipe],
  templateUrl: './star-rating.html',
  styleUrl: './star-rating.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StarRating {
  // May be fractional for averages; stars are filled to the nearest whole star.
  readonly rating = input.required<number>();

  protected readonly max = MAX_RATING;
  protected readonly stars = computed(() =>
    Array.from({ length: MAX_RATING }, (_, index) => index < Math.round(this.rating())),
  );
}
