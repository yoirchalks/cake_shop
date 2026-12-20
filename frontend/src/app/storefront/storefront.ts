import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-storefront',
  imports: [TranslatePipe],
  templateUrl: './storefront.html',
  styleUrl: './storefront.css',
})
export class Storefront {}
