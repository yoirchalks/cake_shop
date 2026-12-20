import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-accounting-tab',
  imports: [TranslatePipe],
  templateUrl: './accounting-tab.html',
  styleUrls: ['../admin-panel.css', './accounting-tab.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountingTab {}
