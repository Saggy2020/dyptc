import { checkRateLimit } from '@/lib/security/rate-limit';

export const AADHAAR_NUMBER_REGEX = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const XSS_VECTOR_REGEX =
  /<\s*\/?\s*(script|iframe|object|embed|svg|style)\b|javascript\s*:|on[a-z]+\s*=|data\s*:\s*text\/html/i;

/**
 * Checks whether input text contains a 12-digit full Aadhaar number pattern.
 */
export function containsFullAadhaar(text: string): boolean {
  return AADHAAR_NUMBER_REGEX.test(text);
}

/**
 * Checks whether text contains active script/HTML injection vectors.
 */
export function hasUnsafeXssPayload(text: string): boolean {
  return XSS_VECTOR_REGEX.test(text);
}

/**
 * Escapes HTML special characters for safe plain-text rendering in non-React contexts.
 */
export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes control characters while preserving multilingual Devanagari/Unicode scripts.
 */
export function stripControlCharacters(raw: string): string {
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

/**
 * Validates user-generated text against DPDP full-Aadhaar exposure and XSS payloads.
 */
export function moderateUserText(
  raw: string,
  fieldLabel = 'Input'
): { ok: true; value: string } | { ok: false; error: string } {
  const cleaned = stripControlCharacters(raw);
  if (containsFullAadhaar(cleaned)) {
    return {
      ok: false,
      error: `${fieldLabel} cannot include a 12-digit Aadhaar number (DPDP privacy rule).`,
    };
  }
  if (hasUnsafeXssPayload(cleaned)) {
    return {
      ok: false,
      error: `${fieldLabel} contains disallowed script or HTML markup.`,
    };
  }
  return { ok: true, value: cleaned };
}

/**
 * Validates an array of string fields with `moderateUserText`.
 */
export function moderateStringList(
  items: string[],
  fieldLabel = 'Entries'
): { ok: true; values: string[] } | { ok: false; error: string } {
  const values: string[] = [];
  for (const item of items) {
    const res = moderateUserText(item, fieldLabel);
    if (!res.ok) return res;
    values.push(res.value);
  }
  return { ok: true, values };
}

/**
 * Extracts client IP key for rate-limiting cleanly from request headers.
 */
export function getRequestIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (!forwarded) return 'local';
  return forwarded.split(',')[0]?.trim() || 'local';
}

/**
 * Enforces a route rate limit bucket and returns a standard 429 JSON error message if exceeded.
 */
export function enforceRateLimit(
  bucketKey: string,
  limit: number,
  windowMs: number
): { allowed: true; remaining: number } | { allowed: false; retryAfterSec: number; error: string } {
  const res = checkRateLimit(bucketKey, limit, windowMs);
  if (res.allowed) return { allowed: true, remaining: res.remaining };
  const retryAfterSec = Math.ceil(windowMs / 1000);
  return {
    allowed: false,
    retryAfterSec,
    error: `Too many requests. Please wait before trying again.`,
  };
}
