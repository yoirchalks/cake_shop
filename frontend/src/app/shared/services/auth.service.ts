import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, shareReplay, switchMap, tap } from 'rxjs';
import { API_BASE_URL } from '../api';

export const AUTH_URL = `${API_BASE_URL}/auth`;

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: 'customer' | 'admin';
  locale: 'en' | 'he';
}

export interface SignupInput {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  locale: AuthUser['locale'];
}

interface AuthResponse {
  user: AuthUser;
  token: string;
}

interface RefreshResponse {
  token: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly token = signal<string | null>(null);
  private readonly currentUser = signal<AuthUser | null>(null);
  private pendingRefresh: Observable<string | null> | null = null;

  readonly user = this.currentUser.asReadonly();
  readonly isAdmin = computed(() => this.currentUser()?.role === 'admin');

  accessToken(): string | null {
    return this.token();
  }

  login(email: string, password: string): Observable<AuthUser> {
    return this.startSession('login', { email, password });
  }

  signup(input: SignupInput): Observable<AuthUser> {
    return this.startSession('signup', input);
  }

  requestPasswordReset(email: string): Observable<void> {
    return this.http.post<void>(`${AUTH_URL}/forgot-password`, { email });
  }

  // The server ends every session on reset, so drop the local one too.
  resetPassword(email: string, code: string, newPassword: string): Observable<void> {
    return this.http
      .post<void>(`${AUTH_URL}/reset-password`, { email, code, newPassword }, { withCredentials: true })
      .pipe(
        tap(() => {
          this.token.set(null);
          this.currentUser.set(null);
        }),
      );
  }

  private startSession(path: 'login' | 'signup', body: object): Observable<AuthUser> {
    return this.http
      .post<AuthResponse>(`${AUTH_URL}/${path}`, body, { withCredentials: true })
      .pipe(
        tap((response) => {
          this.token.set(response.token);
          this.currentUser.set(response.user);
        }),
        map((response) => response.user),
      );
  }

  // The server rotates the refresh cookie on every call, so concurrent callers must share one request.
  refreshToken(): Observable<string | null> {
    this.pendingRefresh ??= this.http
      .post<RefreshResponse>(`${AUTH_URL}/refresh`, {}, { withCredentials: true })
      .pipe(
        map((response): string | null => response.token),
        catchError(() => of(null)),
        tap((token) => {
          this.token.set(token);
          if (!token) this.currentUser.set(null);
        }),
        finalize(() => (this.pendingRefresh = null)),
        shareReplay(1),
      );
    return this.pendingRefresh;
  }

  // Restores the session after a page reload, when only the httpOnly refresh cookie survives.
  restoreSession(): Observable<AuthUser | null> {
    const user = this.currentUser();
    if (user) return of(user);

    return this.refreshToken().pipe(
      switchMap((token) => (token ? this.http.get<AuthUser>(`${AUTH_URL}/me`) : of(null))),
      catchError(() => of(null)),
      tap((restored) => this.currentUser.set(restored)),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${AUTH_URL}/logout`, {}, { withCredentials: true }).pipe(
      catchError(() => of(undefined)),
      map(() => undefined),
      finalize(() => {
        this.token.set(null);
        this.currentUser.set(null);
      }),
    );
  }
}
