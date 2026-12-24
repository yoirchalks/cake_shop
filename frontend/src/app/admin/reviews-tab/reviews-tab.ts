import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import { adminErrorKey } from '../../shared/api-error';
import { StarRating } from '../../shared/components/star-rating/star-rating';
import { injectLocale } from '../../shared/locale';
import { LocalDatePipe } from '../../shared/pipes/local-date';
import { AdminReview, AdminReviewsService } from '../reviews.service';

@Component({
  selector: 'app-reviews-tab',
  imports: [TranslatePipe, StarRating, LocalDatePipe],
  templateUrl: './reviews-tab.html',
  styleUrls: ['../admin-panel.css', './reviews-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewsTab {
  private readonly api = inject(AdminReviewsService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly locale = injectLocale();
  protected readonly reviews = signal<AdminReview[]>([]);
  protected readonly loaded = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly busyId = signal<string | null>(null);
  protected readonly errorKey = signal<string | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadFailed.set(false);
    this.api
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (reviews) => {
          this.reviews.set(reviews);
          this.loaded.set(true);
        },
        error: () => this.loadFailed.set(true),
      });
  }

  protected toggleHidden(review: AdminReview): void {
    this.run(review.id, this.api.setHidden(review.id, !review.hidden), (updated) =>
      this.reviews.update((list) => list.map((item) => (item.id === updated.id ? updated : item))),
    );
  }

  protected remove(review: AdminReview): void {
    if (!confirm(this.translate.instant('ADMIN.REVIEWS.DELETE_CONFIRM'))) {
      return;
    }
    this.run(review.id, this.api.remove(review.id), () =>
      this.reviews.update((list) => list.filter((item) => item.id !== review.id)),
    );
  }

  private run<T>(id: string, request: Observable<T>, onDone: (result: T) => void): void {
    this.busyId.set(id);
    this.errorKey.set(null);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: onDone,
      error: (error: unknown) => {
        this.errorKey.set(adminErrorKey(error, 'ADMIN.REVIEWS.ACTION_ERROR'));
        this.busyId.set(null);
      },
      complete: () => this.busyId.set(null),
    });
  }
}
