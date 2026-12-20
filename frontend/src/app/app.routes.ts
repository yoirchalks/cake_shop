import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./storefront/storefront').then((module) => module.Storefront),
  },
  {
    path: 'admin',
    loadComponent: () => import('./admin/admin').then((module) => module.Admin),
  },
];
