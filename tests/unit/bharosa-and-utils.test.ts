import { describe, expect, it, vi, afterEach } from 'vitest';
import { calculateBharosaScore } from '@/lib/trust/bharosa-engine';
import {
  checkOfferedWageFairness,
  computeCityWageBenchmark,
  getCityWageMultiplier,
} from '@/lib/trust/wage-benchmarks';
import {
  buildWorkerProfilePath,
  buildWorkerQrPayload,
  extractWorkerId,
  isValidWorkerId,
} from '@/lib/qr/worker-qr';
import {
  computeProfileCompleteness,
  formatINR,
  generateWorkerId,
  haversineDistanceKm,
  maskPhoneNumber,
} from '@/lib/utils';
import {
  createSignedSessionToken,
  verifySignedSessionToken,
} from '@/lib/auth/session';
import { getAppUrl, getSessionSecret, isDemoMode, isGeminiConfigured, isSupabaseConfigured } from '@/lib/env';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { moderateReviewText } from '@/lib/services/trust-service';
import { logger } from '@/lib/logger';
import {
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  RateLimitError,
  ValidationError,
  err,
  ok,
  parseJsonBody,
  toErrorResponse,
} from '@/lib/errors';
import type { SessionUser } from '@/types/domain';

describe('KAAM-SETU Core Utilities, QR, Wage Benchmarks & Trust Scoring', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('generates and validates KS-<STATE>-<YY>-<6CHAR> Worker IDs', () => {
    const mhId = generateWorkerId('mh', 26);
    expect(mhId).toMatch(/^KS-MH-26-[A-Z0-9]{6}$/);
    expect(isValidWorkerId(mhId)).toBe(true);

    // Non-alpha state falls back to IN
    const fallbackId = generateWorkerId('12', 2026);
    expect(fallbackId).toMatch(/^KS-IN-26-[A-Z0-9]{6}$/);

    // Invalid IDs & injection strings rejected
    expect(isValidWorkerId('')).toBe(false);
    expect(isValidWorkerId('KS-MH-26-A7K2P')).toBe(false);
    expect(isValidWorkerId('KS-MH-26-A7K2P9!')).toBe(false);
    expect(isValidWorkerId('"; DROP TABLE workers;--')).toBe(false);
  });

  it('builds and parses Worker QR URL payloads safely', () => {
    expect(buildWorkerProfilePath('ks-mh-26-a7k2p9')).toBe('/worker/KS-MH-26-A7K2P9');
    expect(buildWorkerQrPayload('https://dyptc.vercel.app/', 'KS-MH-26-A7K2P9')).toBe(
      'https://dyptc.vercel.app/worker/KS-MH-26-A7K2P9'
    );
    expect(buildWorkerQrPayload('', 'KS-MH-26-A7K2P9')).toBe('/worker/KS-MH-26-A7K2P9');

    expect(extractWorkerId('https://dyptc.vercel.app/worker/ks-mh-26-a7k2p9?src=qr')).toBe(
      'KS-MH-26-A7K2P9'
    );
    expect(extractWorkerId('/worker/custom-id#card')).toBe('CUSTOM-ID');
    expect(extractWorkerId('   ')).toBe('');
  });

  it('computes accurate Haversine distance in kilometers including boundaries', () => {
    const dist = haversineDistanceKm(18.5308, 73.8475, 18.5074, 73.8077);
    expect(dist).toBeGreaterThan(3.5);
    expect(dist).toBeLessThan(6.5);
    expect(haversineDistanceKm(18.52, 73.85, 18.52, 73.85)).toBe(0);
    // Mumbai to Delhi (> 1100 km)
    expect(haversineDistanceKm(19.076, 72.8777, 28.6139, 77.209)).toBeGreaterThan(1100);
  });

  it('formats Indian Rupee amounts and masks phone numbers safely', () => {
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(125000)).toBe('₹1,25,000');
    expect(maskPhoneNumber('+919823011223')).toBe('+91 98*** **223');
    expect(maskPhoneNumber('12345')).toBe('******');
    expect(maskPhoneNumber('')).toBe('******');
  });

  it('computes city-aware wage benchmarks and underpayment alerts', () => {
    expect(getCityWageMultiplier('Mumbai')).toBe(1.12);
    expect(getCityWageMultiplier('  mumbai  ')).toBe(1.12);
    expect(getCityWageMultiplier('UnknownTier3City')).toBe(1.0);

    const benchMumbai = computeCityWageBenchmark('electrician', 'Mumbai');
    expect(benchMumbai.cityMinInr).toBe(780);
    expect(benchMumbai.cityRecommendedInr).toBe(1060);

    const underpaid = checkOfferedWageFairness('electrician', 'Pune', 550);
    expect(underpaid.isUnderpaid).toBe(true);
    expect(underpaid.gapInr).toBe(150);

    const fair = checkOfferedWageFairness('electrician', 'Pune', 900);
    expect(fair.isUnderpaid).toBe(false);
    expect(fair.gapInr).toBe(0);

    const zeroRate = checkOfferedWageFairness('electrician', 'Pune', 0);
    expect(zeroRate.isUnderpaid).toBe(false);
    expect(zeroRate.offeredWageInr).toBe(0);
  });

  it('computes profile completeness across partial and complete profiles', () => {
    const bare = computeProfileCompleteness({
      hasPhoto: false,
      hasBio: false,
      skillsCount: 0,
      hasLocation: false,
      hasWage: false,
      hasToolsOrTransport: false,
      portfolioCount: 0,
      verificationLevel: 'level_0',
    });
    expect(bare.percentage).toBe(15);
    expect(bare.nudges.length).toBe(8);

    const complete = computeProfileCompleteness({
      hasPhoto: true,
      hasBio: true,
      skillsCount: 4,
      hasLocation: true,
      hasWage: true,
      hasToolsOrTransport: true,
      portfolioCount: 3,
      verificationLevel: 'level_3',
    });
    expect(complete.percentage).toBe(100);
    expect(complete.nudges.length).toBe(0);
  });

  it('calculates Bharosa Score (0-100) across all verification tiers and bounds', () => {
    const elite = calculateBharosaScore(
      {
        verification_level: 'level_3',
        jobs_completed_count: 50,
        rating_avg: 5,
        repeat_customers_count: 15,
        portfolio_count: 4,
        avg_response_minutes: 10,
        profile_completeness: 100,
      },
      2
    );
    expect(elite.score).toBe(100);
    expect(elite.tips.length).toBe(0);

    const mid = calculateBharosaScore(
      {
        verification_level: 'level_2',
        jobs_completed_count: 10,
        rating_avg: 4.0,
        repeat_customers_count: 2,
        portfolio_count: 1,
        avg_response_minutes: 25,
        profile_completeness: 60,
      },
      0
    );
    expect(mid.breakdown.verification_pts).toBe(18);
    expect(mid.breakdown.response_pts).toBe(7);

    const unverified = calculateBharosaScore(
      {
        verification_level: 'level_0',
        jobs_completed_count: 0,
        rating_avg: 0,
        repeat_customers_count: 0,
        portfolio_count: 0,
        avg_response_minutes: 90,
        profile_completeness: 20,
      },
      0
    );
    expect(unverified.breakdown.verification_pts).toBe(0);
    expect(unverified.breakdown.rating_pts).toBe(10);
    expect(unverified.breakdown.response_pts).toBe(4);
    expect(unverified.tips.length).toBe(4);
  });

  it('flags spam/PII, URLs, and abuse terms cleanly (including Devanagari non-spam)', () => {
    expect(moderateReviewText('रमेश का काम बहुत साफ और समय पर था।')).toBe('clean');
    expect(moderateReviewText('Call me at 9823011223 for cheap rates')).toBe('flagged_spam');
    expect(moderateReviewText('Check http://spam.example.com now')).toBe('flagged_spam');
    expect(moderateReviewText('Total fraudster behavior on site')).toBe('flagged_abuse');
  });

  it('enforces sliding-window rate limits and window resets', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T10:00:00Z'));
    const key = 'test-rl-window';

    expect(checkRateLimit(key, 2, 10_000)).toEqual({ allowed: true, remaining: 1 });
    expect(checkRateLimit(key, 2, 10_000)).toEqual({ allowed: true, remaining: 0 });
    expect(checkRateLimit(key, 2, 10_000)).toEqual({ allowed: false, remaining: 0 });

    // Advance past window -> resets cleanly
    vi.advanceTimersByTime(11_000);
    expect(checkRateLimit(key, 2, 10_000)).toEqual({ allowed: true, remaining: 1 });
  });

  it('signs, verifies, and rejects tampered or expired session tokens', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T10:00:00Z'));
    const user: SessionUser = {
      id: 'usr-w-test',
      role: 'worker',
      fullName: 'रमेश कांबळे',
      preferredLanguage: 'mr',
      workerId: 'KS-MH-26-A7K2P9',
      isDemo: true,
      dpdpConsented: true,
    };

    const token = createSignedSessionToken(user);
    expect(verifySignedSessionToken(token)?.fullName).toBe('रमेश कांबळे');

    expect(verifySignedSessionToken(undefined)).toBeNull();
    expect(verifySignedSessionToken('no-dot')).toBeNull();
    expect(verifySignedSessionToken('abc.')).toBeNull();
    expect(verifySignedSessionToken(`${token}tamper`)).toBeNull();
    expect(verifySignedSessionToken(`${token.split('.')[0]}.short`)).toBeNull();

    // Advance 8 days -> expired (7-day max age)
    vi.advanceTimersByTime(8 * 24 * 60 * 60 * 1000);
    expect(verifySignedSessionToken(token)).toBeNull();

    // Valid token shape with non-JSON payload throws internally -> returns null
    const badJsonToken = `${Buffer.from('not-json').toString('base64url')}.invalid`;
    expect(verifySignedSessionToken(badJsonToken)).toBeNull();
  });

  it('evaluates env helpers safely across demo and configured modes', () => {
    const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const origKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const origDemo = process.env.NEXT_PUBLIC_DEMO_MODE;
    const origAppUrl = process.env.NEXT_PUBLIC_APP_URL;

    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://demo.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-123';
    process.env.NEXT_PUBLIC_DEMO_MODE = 'false';
    process.env.NEXT_PUBLIC_APP_URL = 'https://dyptc.vercel.app';

    expect(isSupabaseConfigured()).toBe(true);
    expect(isDemoMode()).toBe(false);
    expect(getAppUrl()).toBe('https://dyptc.vercel.app');
    expect(getSessionSecret().length).toBeGreaterThan(10);
    expect(typeof isGeminiConfigured()).toBe('boolean');

    process.env.NEXT_PUBLIC_DEMO_MODE = origDemo;
    process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origKey;
    process.env.NEXT_PUBLIC_APP_URL = origAppUrl;

    expect(computeCityWageBenchmark('unknown-trade', '').city).toBe('Pune');
  });

  it('handles typed Result/AppError helpers, parseJsonBody, and structured logger cleanly', async () => {
    expect(ok(42)).toEqual({ ok: true, data: 42 });
    expect(err('invalid')).toEqual({ ok: false, error: 'invalid' });

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    logger.debug('hidden in test');
    logger.info('hidden in test');
    logger.warn('warn event');
    logger.error('failure event', { step: 'unit' });
    expect(errSpy).toHaveBeenCalledTimes(1);

    expect(new ValidationError('bad').statusCode).toBe(400);
    expect(new AuthenticationError().statusCode).toBe(401);
    expect(new AuthorizationError().statusCode).toBe(403);
    expect(new NotFoundError().statusCode).toBe(404);
    expect(new RateLimitError().statusCode).toBe(429);

    const parsedOk = await parseJsonBody<{ a: number }>(
      new Request('http://localhost/api/test', { method: 'POST', body: '{"a":1}' })
    );
    expect(parsedOk).toEqual({ ok: true, data: { a: 1 } });

    const parsedBad = await parseJsonBody(
      new Request('http://localhost/api/test', { method: 'POST', body: '{not-json' })
    );
    expect(parsedBad.ok).toBe(false);
    if (!parsedBad.ok) {
      const resp = toErrorResponse(parsedBad.error);
      expect(resp.status).toBe(400);
    }

    const unknownResp = toErrorResponse(new Error('unexpected crash'), 'Safe fallback');
    expect(unknownResp.status).toBe(500);
    expect((await unknownResp.json()).error).toBe('Safe fallback');
    errSpy.mockRestore();
  });
});
