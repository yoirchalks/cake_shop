import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-file-selector',
  imports: [TranslatePipe],
  templateUrl: './file-selector.html',
  styleUrl: './file-selector.css',
})
export class FileSelector {
  readonly label = input.required<string>();
  readonly name = input.required<string>();
  readonly accept = input('*');
  readonly required = input(false);

  readonly fileSelected = output<File>();

  protected readonly fileName = signal('');

  protected onChange(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.fileName.set(file?.name ?? '');
    if (file) {
      this.fileSelected.emit(file);
    }
  }
}
