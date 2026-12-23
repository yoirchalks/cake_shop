import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { apiErrorCode } from '../../shared/api-error';
import { injectLocale } from '../../shared/locale';
import { AdminStreet, StreetsService } from '../streets.service';

@Component({
  selector: 'app-streets-tab',
  imports: [TranslatePipe],
  templateUrl: './streets-tab.html',
  styleUrls: ['../admin-panel.css', './streets-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StreetsTab {
  private readonly api = inject(StreetsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly locale = injectLocale();

  private readonly list = signal<AdminStreet[]>([]);
  protected readonly loaded = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly error = signal<'duplicate' | 'failed' | null>(null);
  protected readonly busy = signal(false);
  protected readonly nameEn = signal('');
  protected readonly nameHe = signal('');

  protected readonly streets = computed(() => {
    const locale = this.locale();
    return [...this.list()].sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale));
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadFailed.set(false);
    this.api
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (streets) => {
          this.list.set(streets);
          this.loaded.set(true);
        },
        error: () => this.loadFailed.set(true),
      });
  }

  protected setName(field: 'en' | 'he', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    (field === 'en' ? this.nameEn : this.nameHe).set(value);
  }

  protected add(event: Event): void {
    event.preventDefault();
    const en = this.nameEn().trim();
    const he = this.nameHe().trim();
    if (!en || !he || this.busy()) return;
    this.start();
    this.api
      .create(en, he)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (street) => {
          this.list.update((list) => [...list, street]);
          this.nameEn.set('');
          this.nameHe.set('');
          this.busy.set(false);
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  protected toggle(street: AdminStreet): void {
    this.start();
    this.api
      .setActive(street.id, !street.active)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.list.update((list) => list.map((item) => (item.id === updated.id ? updated : item)));
          this.busy.set(false);
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  private start(): void {
    this.busy.set(true);
    this.error.set(null);
  }

  private fail(error: unknown): void {
    this.error.set(apiErrorCode(error) === 'DUPLICATE' ? 'duplicate' : 'failed');
    this.busy.set(false);
  }
}
