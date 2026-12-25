import { Routes } from '@angular/router';
import { adminGuard } from './admin/admin.guard';
import { authGuard } from './orders/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./landing/landing').then((module) => module.Landing),
  },
  {
    path: 'shop',
    loadComponent: () => import('./storefront/storefront').then((module) => module.Storefront),
  },
  {
    path: 'freezer',
    loadComponent: () => import('./storefront/freezer/freezer').then((module) => module.Freezer),
  },
  {
    path: 'shop/:slug',
    loadComponent: () =>
      import('./storefront/product-page/product-page').then((module) => module.ProductPage),
  },
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login').then((module) => module.Login),
  },
  {
    path: 'signup',
    loadComponent: () => import('./auth/signup/signup').then((module) => module.Signup),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./auth/forgot-password/forgot-password').then((module) => module.ForgotPassword),
  },
  {
    path: 'checkout',
    loadComponent: () => import('./checkout/checkout').then((module) => module.Checkout),
  },
  {
    path: 'orders',
    canActivate: [authGuard],
    loadComponent: () => import('./orders/my-orders/my-orders').then((module) => module.MyOrders),
  },
  {
    path: 'orders/lookup',
    loadComponent: () =>
      import('./orders/order-lookup/order-lookup').then((module) => module.OrderLookup),
  },
  {
    path: 'orders/:id',
    loadComponent: () =>
      import('./orders/order-detail/order-detail').then((module) => module.OrderDetail),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin').then((module) => module.Admin),
  },
];
