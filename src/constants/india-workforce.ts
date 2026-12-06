/**
 * Centralized KAAM-SETU domain constants, limits, and geographic presets.
 */

export const DEFAULT_CITY = 'Pune';
export const DEFAULT_STATE_CODE = 'MH';

/** Mapping of lowercase Indian city names to two-letter state codes for Worker IDs. */
export const CITY_STATE_MAP: Readonly<Record<string, string>> = {
  pune: 'MH',
  mumbai: 'MH',
  nashik: 'MH',
  nagpur: 'MH',
  thane: 'MH',
  delhi: 'DL',
  noida: 'UP',
  gurugram: 'HR',
  bengaluru: 'KA',
  jaipur: 'RJ',
  hyderabad: 'TS',
  chennai: 'TN',
  ahmedabad: 'GJ',
  kolkata: 'WB',
};

/** Demo OTP used strictly when demo mode is enabled. */
export const DEMO_OTP_CODE = '123456';

/** Crockford-inspired Worker ID suffix alphabet omitting lookalike I/O/0/1 characters. */
export const WORKER_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const WORKER_ID_SUFFIX_LENGTH = 6;

/** UI & matching bounds. */
export const COMPARE_MAX_WORKERS = 3;
export const RECENTLY_VIEWED_MAX = 6;
export const MAX_JOB_SITE_PHOTOS = 4;
export const MAX_REVIEW_PHOTOS = 3;
export const DISCOVERY_PAGE_SIZE = 12;

/** Media compression and server upload safety limits. */
export const MEDIA_LIMITS = {
  maxImageDataUrlBytes: 2_500_000,
  maxVideoDataUrlBytes: 8_000_000,
  maxServerRawBytes: 5_000_000,
} as const;

/** Rate-limit presets (requests / windowMs). */
export const RATE_LIMITS = {
  otpSend: { max: 5, windowMs: 120_000 },
  otpVerify: { max: 8, windowMs: 300_000 },
  otpLockout: { maxFailedAttempts: 5, lockDurationMs: 600_000 },
  aiSearch: { max: 30, windowMs: 60_000 },
  aiAssist: { max: 20, windowMs: 60_000 },
  upload: { max: 15, windowMs: 60_000 },
  review: { max: 8, windowMs: 60_000 },
  report: { max: 6, windowMs: 60_000 },
} as const;
