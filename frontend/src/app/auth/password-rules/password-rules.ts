import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import {
  COMPLEXITY_CLASSES,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  REQUIRED_COMPLEXITY_CLASSES,
  complexityClassCount,
  containsPersonalInfo,
} from '../auth-validators';

interface PasswordRule {
  readonly key: string;
  readonly met: boolean;
  readonly nested?: boolean;
}

@Component({
  selector: 'app-password-rules',
  imports: [TranslatePipe],
  templateUrl: './password-rules.html',
  styleUrl: './password-rules.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordRules {
  readonly password = input.required<string>();
  readonly fullName = input('');
  readonly email = input('');

  protected readonly rules = computed<PasswordRule[]>(() => {
    const password = this.password();
    return [
      {
        key: 'PASSWORD_RULES.LENGTH',
        met: password.length >= MIN_PASSWORD_LENGTH && password.length <= MAX_PASSWORD_LENGTH,
      },
      {
        key: 'PASSWORD_RULES.CHARACTER_TYPES',
        met: complexityClassCount(password) >= REQUIRED_COMPLEXITY_CLASSES,
      },
      ...Object.entries(COMPLEXITY_CLASSES).map(([name, pattern]) => ({
        key: `PASSWORD_RULES.${name}`,
        met: pattern.test(password),
        nested: true,
      })),
      {
        key: 'PASSWORD_RULES.NOT_PERSONAL',
        met: password !== '' && !containsPersonalInfo(password, this.fullName(), this.email()),
      },
    ];
  });
}
