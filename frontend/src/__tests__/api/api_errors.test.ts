import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { api } from '@/api';

describe('ApiClient Error Formatting and 401 Handling', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
    api.setToken('test-token-123');
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('formats FastAPI 422 validation error arrays cleanly', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 422,
      statusText: 'Unprocessable Entity',
      json: async () => ({
        detail: [
          { loc: ['body', 'email'], msg: 'value is not a valid email address', type: 'value_error' },
          { loc: ['body', 'password'], msg: 'ensure this value has at least 8 characters', type: 'value_error' },
        ],
      }),
    } as unknown as Response);

    await expect(api.register({ full_name: 'Test', email: 'invalid', password: '123' })).rejects.toThrow(
      "Field 'email': value is not a valid email address; Field 'password': ensure this value has at least 8 characters"
    );
  });

  it('handles 401 by clearing auth token and dispatching pavitraair:unauthorized event', async () => {
    const eventHandler = vi.fn();
    window.addEventListener('pavitraair:unauthorized', eventHandler);

    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      json: async () => ({
        detail: 'Could not validate credentials',
      }),
    } as unknown as Response);

    await expect(api.getCurrentUser()).rejects.toThrow('Could not validate credentials');

    expect(api.getToken()).toBeNull();
    expect(eventHandler).toHaveBeenCalled();

    window.removeEventListener('pavitraair:unauthorized', eventHandler);
  });

  it('rejects HTML responses (such as SPA fallback) with a descriptive API error', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: {
        get: (name: string) => (name.toLowerCase() === 'content-type' ? 'text/html; charset=utf-8' : null),
      },
      json: async () => ({}),
    } as unknown as Response);

    await expect(api.getHealth()).rejects.toThrow(/Received HTML instead of JSON/i);
  });
});
