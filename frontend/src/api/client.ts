import { ApiResponse, AuthResponse } from '@/shared/types';

const LOCAL_BACKEND_PATTERN =
  /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i;

const INVALID_PROD_CONFIG_MSG =
  'Invalid production API configuration: VITE_API_BASE_URL cannot point to localhost or 127.0.0.1.';

export function isLocalBackendUrl(url: string): boolean {
  return LOCAL_BACKEND_PATTERN.test(url.trim());
}

export function resolveApiBaseUrl(
  rawUrl: string | undefined = import.meta.env.VITE_API_BASE_URL,
  isProd: boolean = import.meta.env.PROD
): string {
  const normalized = (rawUrl ?? '').trim().replace(/\/+$/, '');
  if (isProd && normalized && isLocalBackendUrl(normalized)) {
    console.error(`[ApiClient] ${INVALID_PROD_CONFIG_MSG}`);
    return '';
  }
  return normalized;
}

export const API_BASE = resolveApiBaseUrl();

function getCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)pavitraair_csrf=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export class ApiTransport {
  protected base: string;
  private invalidProdConfig: boolean = false;
  private token: string | null = null;
  private language: string = 'en';

  constructor(baseUrl: string, isProd: boolean = import.meta.env.PROD) {
    const normalized = baseUrl.trim().replace(/\/+$/, '');
    const rawEnvUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim();
    if (isProd && ((normalized && isLocalBackendUrl(normalized)) || (baseUrl === API_BASE && rawEnvUrl && isLocalBackendUrl(rawEnvUrl)))) {
      this.invalidProdConfig = true;
      this.base = '';
    } else {
      this.base = normalized;
    }
    this.token = null;
    this.language = 'en';
  }

  public setToken(token: string | null) {
    this.token = token;
  }

  public getToken(): string | null {
    return this.token;
  }

  public setLanguage(lang: string) {
    this.language = lang;
  }

  public getLanguage(): string {
    return this.language;
  }

  public async refreshToken(): Promise<ApiResponse<AuthResponse> | null> {
    if (this.invalidProdConfig) {
      return null;
    }
    try {
      const url = `${this.base}/api/auth/refresh`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'include',
      });
      if (!response.ok) {
        return null;
      }
      const contentType = response.headers?.get?.('content-type') || '';
      if (contentType.includes('text/html')) {
        return null;
      }
      const data: ApiResponse<AuthResponse> = await response.json();
      if (data.success && data.data?.access_token) {
        this.setToken(data.data.access_token);
        return data;
      }
      return null;
    } catch {
      return null;
    }
  }

  public async request<T>(endpoint: string, options?: RequestInit & { _isRetry?: boolean }): Promise<T> {
    if (this.invalidProdConfig) {
      throw new Error(INVALID_PROD_CONFIG_MSG);
    }

    const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${this.base}${normalizedEndpoint}`;
    const token = this.getToken();
    const csrfToken = getCsrfCookie();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'Accept-Language': this.language,
      'X-Requested-With': 'XMLHttpRequest',
      ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers as Record<string, string> || {}),
    };

    try {
      const response = await fetch(url, {
        credentials: 'include',
        ...options,
        headers,
      });

      if (!response.ok) {
        if (response.status === 401) {
          if (!options?._isRetry && normalizedEndpoint !== '/api/auth/refresh' && normalizedEndpoint !== '/api/auth/login') {
            const refreshed = await this.refreshToken();
            if (refreshed && refreshed.data?.access_token) {
              return await this.request<T>(normalizedEndpoint, {
                ...options,
                _isRetry: true,
              });
            }
          }

          this.setToken(null);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('pavitraair:unauthorized', { detail: { endpoint: normalizedEndpoint } })
            );
          }
        }

        const errorBody = await response.json().catch(() => ({}));
        let message = '';
        if (Array.isArray(errorBody.detail)) {
          message = errorBody.detail
            .map((item: { loc?: (string | number)[]; msg?: string }) => {
              const field = Array.isArray(item.loc)
                ? item.loc.slice(1).join('.') || item.loc[0]
                : item.loc || 'Field';
              return `Field '${field}': ${item.msg || 'Invalid value'}`;
            })
            .join('; ');
        } else if (typeof errorBody.detail === 'string') {
          message = errorBody.detail;
        } else if (errorBody.message) {
          message = errorBody.message;
        } else {
          message = `API error: ${response.status} ${response.statusText}`;
        }
        throw new Error(message);
      }

      const contentType = response.headers?.get?.('content-type') || '';
      if (contentType.includes('text/html')) {
        throw new Error(
          `Received HTML instead of JSON from ${url}. Verify VITE_API_BASE_URL is configured.`
        );
      }

      return await response.json();
    } catch (err) {
      console.warn(`[ApiClient] Request to ${url} failed:`, err);
      throw err;
    }
  }
}
