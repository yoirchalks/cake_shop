import { ChangeDetectionStrategy, Component, ElementRef, contentChild, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

// Wraps a projected `<input #passwordInput type="password">` with a show/hide toggle.
@Component({
  selector: 'app-password-field',
  imports: [TranslatePipe],
  templateUrl: './password-field.html',
  styleUrl: './password-field.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordField {
  private readonly input = contentChild.required<ElementRef<HTMLInputElement>>('passwordInput');
  protected readonly visible = signal(false);

  protected toggle(): void {
    this.visible.update((visible) => !visible);
    this.input().nativeElement.type = this.visible() ? 'text' : 'password';
  }
}
