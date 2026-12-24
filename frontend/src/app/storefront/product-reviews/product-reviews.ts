import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { catchError, combineLatest, of, switchMap } from 'rxjs';
import { apiErrorCode } from '../../shared/api-error';
import { StarRating } from '../../shared/components/star-rating/star-rating';
import { injectLocale } from '../../shared/locale';
import {
  MAX_RATING,
  MAX_REVIEW_COMMENT,
  MAX_REVIEW_NAME,
  MyReview,
  ProductReviews as ProductReviewsData,
  Review,
} from '../../shared/models/review';
import { LocalDatePipe } from '../../shared/pipes/local-date';
import { AuthService } from '../../shared/services/auth.service';
import { ReviewsService } from '../../shared/services/reviews.service';

// "Dana Katz" -> "Dana K."
function suggestedName(fullName: string | undefined): string {
  const [first = '', last = ''] = (fullName ?? '').trim().split(/\s+/);
  return last ? `${first} ${last[0]}.` : first;
}

@Component({
  selector: 'app-product-reviews',
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, StarRating, LocalDatePipe],
  templateUrl: './product-reviews.html',
  styleUrl: './product-reviews.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductReviews {
  private readonly api = inject(ReviewsService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly slug = input.required<string>();

  protected readonly locale = injectLocale();
  protected readonly user = this.auth.user;
  protected readonly ratings = Array.from({ length: MAX_RATING }, (_, index) => index + 1);
  protected readonly maxName = MAX_REVIEW_NAME;
  protected readonly maxComment = MAX_REVIEW_COMMENT;

  protected readonly summary = signal<ProductReviewsData | null>(null);
  protected readonly loadFailed = signal(false);
  protected readonly mine = signal<MyReview | null>(null);
  protected readonly editing = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorKey = signal<string | null>(null);

  protected readonly form = new FormGroup({
    rating: new FormControl<number | null>(null, Validators.required),
    displayName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(MAX_REVIEW_NAME)],
    }),
    comment: new FormControl('', {
      nonNullable: true,
      validators: Validators.maxLength(MAX_REVIEW_COMMENT),
    }),
  });
  protected readonly selectedRating = toSignal(this.form.controls.rating.valueChanges, {
    initialValue: null,
  });

  protected readonly myReview = computed(() => this.mine()?.review ?? null);
  protected readonly showForm = computed(
    () => this.editing() || (!this.myReview() && (this.mine()?.eligible ?? false)),
  );

  constructor() {
    const slug$ = toObservable(this.slug);
    slug$
      .pipe(
        switchMap((slug) =>
          this.api.list(slug).pipe(
            catchError(() => {
              this.loadFailed.set(true);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((summary) => this.summary.set(summary));

    combineLatest([slug$, toObservable(this.auth.user)])
      .pipe(
        switchMap(([slug, user]) =>
          user ? this.api.mine(slug).pipe(catchError(() => of(null))) : of(null),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((mine) => {
        this.mine.set(mine);
        this.editing.set(false);
        this.resetForm(mine?.review ?? null);
      });
  }

  protected reload(): void {
    this.loadFailed.set(false);
    this.api
      .list(this.slug())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (summary) => this.summary.set(summary),
        error: () => this.loadFailed.set(true),
      });
  }

  protected edit(): void {
    this.resetForm(this.myReview());
    this.errorKey.set(null);
    this.editing.set(true);
  }

  protected cancel(): void {
    this.editing.set(false);
    this.errorKey.set(null);
  }

  protected submit(): void {
    const { rating, displayName, comment } = this.form.getRawValue();
    if (this.form.invalid || rating === null || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.errorKey.set(null);
    this.api
      .save(this.slug(), {
        rating,
        displayName: displayName.trim(),
        comment: comment.trim() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (review) => {
          this.mine.update((mine) => ({ eligible: mine?.eligible ?? true, review }));
          this.editing.set(false);
          this.saving.set(false);
          this.reload();
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  protected remove(): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.errorKey.set(null);
    this.api
      .remove(this.slug())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.mine.update((mine) => mine && { ...mine, review: null });
          this.resetForm(null);
          this.editing.set(false);
          this.saving.set(false);
          this.reload();
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  private fail(error: unknown): void {
    const code = apiErrorCode(error);
    this.errorKey.set(
      code === 'NOT_CONFIRMED_BUYER' || code === 'RATE_LIMITED'
        ? `REVIEWS.ERRORS.${code}`
        : 'REVIEWS.ERRORS.GENERIC',
    );
    this.saving.set(false);
  }

  private resetForm(review: Review | null): void {
    this.form.reset({
      rating: review?.rating ?? null,
      displayName: review?.displayName ?? suggestedName(this.user()?.fullName),
      comment: review?.comment ?? '',
    });
  }
}
