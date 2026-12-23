import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const envMock = vi.hoisted(() => ({
  env: { BREVO_API_KEY: '', MAIL_FROM_EMAIL: 'shop@example.com', MAIL_FROM_NAME: 'GreatCakes' },
}));
vi.mock('../config/env.js', () => envMock);

const { sendEmail } = await import('./mail.service.js');

const job = { kind: 'login-otp', to: 'customer@example.com', locale: 'en', values: { code: '123456' } } as const;
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  envMock.env.BREVO_API_KEY = 'test-key';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sendEmail', () => {
  it('sends the rendered email through Brevo', async () => {
    fetchMock.mockResolvedValue(new Response('{"messageId":"<1@brevo>"}', { status: 201 }));

    await sendEmail(job);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init.headers).toMatchObject({ 'api-key': 'test-key' });
    const body = JSON.parse(init.body as string);
    expect(body.sender).toEqual({ name: 'GreatCakes', email: 'shop@example.com' });
    expect(body.to).toEqual([{ email: 'customer@example.com' }]);
    expect(body.textContent).toContain('123456');
    expect(body.subject).not.toBe('');
  });

  it('throws when Brevo rejects the email', async () => {
    fetchMock.mockResolvedValue(new Response('{"code":"unauthorized"}', { status: 401 }));

    await expect(sendEmail(job)).rejects.toThrow('Brevo returned 401');
  });

  it('logs instead of sending when no API key is set', async () => {
    envMock.env.BREVO_API_KEY = '';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await sendEmail(job);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('123456'));
    warn.mockRestore();
  });
});
