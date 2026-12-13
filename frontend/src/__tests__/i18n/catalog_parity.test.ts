import { describe, it, expect } from 'vitest';
import enCatalog from '@/i18n/locales/en.json';
import hiCatalog from '@/i18n/locales/hi.json';
import guCatalog from '@/i18n/locales/gu.json';

describe('Frontend Translation Catalog Parity', () => {
  const enKeys = Object.keys(enCatalog);
  const hiKeys = Object.keys(hiCatalog);
  const guKeys = Object.keys(guCatalog);

  it('has identical keys across en, hi, and gu catalogs', () => {
    const missingInHi = enKeys.filter((k) => !hiKeys.includes(k));
    const missingInGu = enKeys.filter((k) => !guKeys.includes(k));

    expect(missingInHi).toEqual([]);
    expect(missingInGu).toEqual([]);
    expect(hiKeys.length).toBe(enKeys.length);
    expect(guKeys.length).toBe(enKeys.length);
  });

  it('all translation entries are non-empty strings', () => {
    enKeys.forEach((k) => {
      expect((enCatalog as Record<string, string>)[k]?.trim()).toBeTruthy();
      expect((hiCatalog as Record<string, string>)[k]?.trim()).toBeTruthy();
      expect((guCatalog as Record<string, string>)[k]?.trim()).toBeTruthy();
    });
  });

  it('Hindi catalog contains Devanagari characters in localized text', () => {
    const devanagariRegex = /[\u0900-\u097F]/;
    const hiValues = Object.values(hiCatalog as Record<string, string>);
    const sampleMatches = hiValues.filter((v) => devanagariRegex.test(v));
    expect(sampleMatches.length).toBeGreaterThan(hiValues.length * 0.85);
  });

  it('Gujarati catalog contains Gujarati characters in localized text', () => {
    const gujaratiRegex = /[\u0A80-\u0AFF]/;
    const guValues = Object.values(guCatalog as Record<string, string>);
    const sampleMatches = guValues.filter((v) => gujaratiRegex.test(v));
    expect(sampleMatches.length).toBeGreaterThan(guValues.length * 0.85);
  });
});
