import '@testing-library/jest-dom';
import 'vitest-axe/extend-expect';
import * as matchers from 'vitest-axe/matchers';
import type { AxeMatchers } from 'vitest-axe/matchers';
import { expect, vi, beforeEach } from 'vitest';

declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any, @typescript-eslint/no-empty-object-type
  interface Assertion<T = any> extends AxeMatchers {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface AsymmetricMatchersContaining extends AxeMatchers {}
}

expect.extend(matchers);

// Global safe fetch mock so tests don't attempt real network connections to port 3000
const safeMockFetch = () =>
  Promise.resolve({
    ok: true,
    status: 200,
    json: async () => ({ success: true, message: 'OK', data: [] }),
  } as any);

beforeEach(() => {
  const fetchFn = vi.fn().mockImplementation(safeMockFetch);
  global.fetch = fetchFn;
  globalThis.fetch = fetchFn;
  if (typeof window !== 'undefined') {
    window.fetch = fetchFn;
  }
});

// Mock ResizeObserver for Recharts
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};
