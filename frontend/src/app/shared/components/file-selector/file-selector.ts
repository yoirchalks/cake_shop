import { Component, ElementRef, input, output, signal, viewChild } from '@angular/core';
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
  readonly multiple = input(false);

  readonly fileSelected = output<File>();
  readonly filesSelected = output<File[]>();

  protected readonly fileName = signal('');
  protected readonly fileCount = signal(0);

  private readonly nativeInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  reset(): void {
    this.nativeInput().nativeElement.value = '';
    this.fileName.set('');
    this.fileCount.set(0);
  }

  protected onChange(event: Event): void {
    const files = Array.from((event.target as HTMLInputElement).files ?? []);
    this.fileName.set(files[0]?.name ?? '');
    this.fileCount.set(files.length);
    if (files.length) {
      this.fileSelected.emit(files[0]);
      this.filesSelected.emit(files);
    }
  }
}
