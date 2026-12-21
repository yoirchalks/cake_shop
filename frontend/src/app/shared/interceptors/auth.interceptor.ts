import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
  HttpStatusCode,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { API_BASE_URL } from '../api';
import { AUTH_URL, AuthService } from '../services/auth.service';

const SESSION_URLS = ['login', 'signup', 'refresh', 'logout'].map((path) => `${AUTH_URL}/${path}`);

function withToken(request: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(API_BASE_URL) || SESSION_URLS.includes(request.url)) {
    return next(request);
  }

  const auth = inject(AuthService);
  return next(withToken(request, auth.accessToken())).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== HttpStatusCode.Unauthorized) {
        return throwError(() => error);
      }
      return auth
        .refreshToken()
        .pipe(
          switchMap((token) =>
            token ? next(withToken(request, token)) : throwError(() => error),
          ),
        );
    }),
  );
};
