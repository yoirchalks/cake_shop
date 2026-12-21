import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../shared/services/auth.service';

export const ADMIN_LOGIN_PATH = '/admin/login';

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AuthService)
    .restoreSession()
    .pipe(map((user) => user?.role === 'admin' || router.parseUrl(ADMIN_LOGIN_PATH)));
};
