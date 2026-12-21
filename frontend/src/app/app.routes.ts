import { Routes } from '@angular/router';
import { adminGuard } from './admin/admin.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./storefront/storefront').then((module) => module.Storefront),
  },
  {
    path: 'admin/login',
    loadComponent: () => import('./admin/login/login').then((module) => module.Login),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin').then((module) => module.Admin),
  },
];
