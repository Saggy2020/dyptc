import { describe, expect, it } from 'vitest';
import en from '@/messages/en.json';
import hi from '@/messages/hi.json';
import mr from '@/messages/mr.json';
import {
  DEFAULT_LOCALE,
  LOCALE_REGISTRY,
  SUPPORTED_LOCALES,
  isValidLocale,
} from '@/i18n/config';

function collectLeafKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

function getByPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, seg) => {
    if (acc && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[seg];
    }
    return undefined;
  }, obj);
}

describe('KAAM-SETU Multilingual i18n Key Parity & Config', () => {
  it('en, hi, and mr message catalogs contain identical nested keys and non-empty strings', () => {
    const enKeys = collectLeafKeys(en);
    const hiKeys = collectLeafKeys(hi);
    const mrKeys = collectLeafKeys(mr);

    expect(enKeys.length).toBeGreaterThan(50);
    expect(hiKeys).toEqual(enKeys);
    expect(mrKeys).toEqual(enKeys);

    for (const key of enKeys) {
      const enVal = getByPath(en, key);
      const hiVal = getByPath(hi, key);
      const mrVal = getByPath(mr, key);
      expect(typeof enVal === 'string' && enVal.trim().length > 0).toBe(true);
      expect(typeof hiVal === 'string' && hiVal.trim().length > 0).toBe(true);
      expect(typeof mrVal === 'string' && mrVal.trim().length > 0).toBe(true);
    }
  });

  it('registers metadata and validates supported locales safely', () => {
    expect(DEFAULT_LOCALE).toBe('en');
    for (const loc of SUPPORTED_LOCALES) {
      expect(LOCALE_REGISTRY[loc]).toBeDefined();
      expect(LOCALE_REGISTRY[loc].nativeLabel.length).toBeGreaterThan(0);
      expect(isValidLocale(loc)).toBe(true);
    }
    expect(isValidLocale('fr')).toBe(false);
    expect(isValidLocale('')).toBe(false);
    expect(isValidLocale(null)).toBe(false);
  });
});
