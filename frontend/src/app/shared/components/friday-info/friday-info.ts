import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectLocale } from '../../locale';
import { FridayDetails } from '../../models/order';
import { BilingualPipe } from '../../pipes/bilingual';
import { LocalDatePipe } from '../../pipes/local-date';

@Component({
  selector: 'app-friday-info',
  imports: [TranslatePipe, BilingualPipe, LocalDatePipe],
  templateUrl: './friday-info.html',
  styleUrl: './friday-info.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FridayInfo {
  readonly friday = input.required<FridayDetails>();
  readonly showCutoff = input(true);

  protected readonly locale = injectLocale();
}
