import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { FileSelector } from '../../../shared/components/file-selector/file-selector';
import { AdminProduct } from '../admin-products.service';
import {
  MAX_PRODUCT_IMAGES,
  PRODUCT_IMAGE_TYPES,
  validProductImages,
} from '../product-images-rules';

@Component({
  selector: 'app-product-images',
  imports: [TranslatePipe, FileSelector],
  templateUrl: './product-images.html',
  styleUrls: ['../../admin-panel.css', './product-images.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductImages {
  readonly product = input.required<AdminProduct>();
  readonly busy = input(false);

  readonly add = output<File[]>();
  // The new image order; images left out are deleted.
  readonly reorder = output<string[]>();

  private readonly fileSelector = viewChild(FileSelector);

  protected readonly imageTypes = PRODUCT_IMAGE_TYPES;
  protected readonly maxImages = MAX_PRODUCT_IMAGES;
  protected readonly imageError = signal(false);
  protected readonly remaining = computed(
    () => MAX_PRODUCT_IMAGES - this.product().imageUrls.length,
  );

  protected onFilesSelected(files: File[]): void {
    const valid = validProductImages(files, this.remaining());
    this.imageError.set(!valid);
    this.fileSelector()?.reset();
    if (valid) {
      this.add.emit(files);
    }
  }

  protected makeCover(url: string): void {
    const urls = this.product().imageUrls;
    this.reorder.emit([url, ...urls.filter((item) => item !== url)]);
  }

  protected removeImage(url: string): void {
    this.reorder.emit(this.product().imageUrls.filter((item) => item !== url));
  }
}
