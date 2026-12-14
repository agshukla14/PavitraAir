import { API_BASE, isLocalBackendUrl } from '@/api/client';

export function formatAuthErrorMessage(err: unknown): string {
  if (!err) return 'An unexpected error occurred. Please try again.';
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();

  // Network failure
  if (
    err instanceof TypeError ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('connection refused') ||
    lower.includes('network connection timeout') ||
    lower.includes('cannot reach')
  ) {
    if (import.meta.env.DEV && (!API_BASE || isLocalBackendUrl(API_BASE))) {
      return 'Cannot reach the server. Make sure the backend is running (http://127.0.0.1:8000).';
    }
    return 'Cannot reach the backend server. Please check your connection or try again in a moment.';
  }

  // 401 / Invalid credentials
  if (
    lower.includes('401') ||
    lower.includes('invalid email or password') ||
    lower.includes('invalid credentials') ||
    lower.includes('could not validate credentials')
  ) {
    return 'Invalid email or password.';
  }

  // 429 Rate limiting
  if (lower.includes('429') || lower.includes('rate limit') || lower.includes('too many attempts')) {
    const secondsMatch = msg.match(/(\d+)\s*(?:seconds|s\b)/i) || msg.match(/wait\s*(\d+)/i);
    const seconds = secondsMatch ? secondsMatch[1] : '60';
    return `Too many attempts. Try again in ${seconds} seconds.`;
  }

  // 5xx Server error
  if (
    lower.includes('500') ||
    lower.includes('502') ||
    lower.includes('503') ||
    lower.includes('504') ||
    lower.includes('internal server error') ||
    lower.includes('something went wrong on our side')
  ) {
    return 'Something went wrong on our side. Please try again.';
  }

  return msg;
}

export function getPasswordStrength(pwd: string): number {
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  return score;
}
