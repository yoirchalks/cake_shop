import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../api';
import { AUTH_URL, AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

const ADMIN_URL = `${API_BASE_URL}/admin/products`;

describe('authInterceptor', () => {
  let http: HttpTestingController;
  let client: HttpClient;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);

    TestBed.inject(AuthService).login('admin@example.com', 'secret').subscribe();
    http.expectOne(`${AUTH_URL}/login`).flush({ user: {}, token: 'old-token' });
  });

  afterEach(() => http.verify());

  it('adds the bearer token to API requests only', () => {
    client.get(ADMIN_URL).subscribe();
    client.get('https://example.com/data').subscribe();

    expect(http.expectOne(ADMIN_URL).request.headers.get('Authorization')).toBe('Bearer old-token');
    expect(http.expectOne('https://example.com/data').request.headers.has('Authorization')).toBeFalse();
  });

  it('refreshes once and retries concurrent requests after a 401', () => {
    let results = 0;
    client.get(ADMIN_URL).subscribe(() => results++);
    client.get(ADMIN_URL).subscribe(() => results++);

    for (const request of http.match(ADMIN_URL)) {
      request.flush(null, { status: 401, statusText: 'Unauthorized' });
    }
    http.expectOne(`${AUTH_URL}/refresh`).flush({ token: 'new-token' });

    const retries = http.match(ADMIN_URL);
    expect(retries.length).toBe(2);
    for (const retry of retries) {
      expect(retry.request.headers.get('Authorization')).toBe('Bearer new-token');
      retry.flush({});
    }
    expect(results).toBe(2);
  });

  it('passes the 401 on when the refresh fails', () => {
    let status = 0;
    client.get(ADMIN_URL).subscribe({ error: (error: { status: number }) => (status = error.status) });

    http.expectOne(ADMIN_URL).flush(null, { status: 401, statusText: 'Unauthorized' });
    http.expectOne(`${AUTH_URL}/refresh`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(TestBed.inject(AuthService).accessToken()).toBeNull();
  });
});
