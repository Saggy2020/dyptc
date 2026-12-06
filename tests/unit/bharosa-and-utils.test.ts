import { describe, expect, it } from 'vitest';
import { calculateBharosaScore } from '@/lib/trust/bharosa-engine';
import {
  computeProfileCompleteness,
  formatINR,
  generateWorkerId,
  haversineDistanceKm,
  maskPhoneNumber,
} from '@/lib/utils';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { moderateReviewText } from '@/lib/services/trust-service';

describe('KAAM-SETU Core Utilities & Trust Scoring', () => {
  it('generates valid KS-<STATE>-<YY>-<6CHAR> Worker IDs', () => {
    const id = generateWorkerId('mh', 26);
    expect(id).toMatch(/^KS-MH-26-[A-Z0-9]{6}$/);
  });

  it('computes accurate Haversine distance in kilometers', () => {
    // Pune Shivajinagar to Kothrud (~4-6 km)
    const dist = haversineDistanceKm(18.5308, 73.8475, 18.5074, 73.8077);
    expect(dist).toBeGreaterThan(3.5);
    expect(dist).toBeLessThan(6.5);

    // Same coordinates -> 0
    expect(haversineDistanceKm(18.52, 73.85, 18.52, 73.85)).toBe(0);
  });

  it('formats Indian Rupee amounts with Indian comma grouping', () => {
    expect(formatINR(125000)).toBe('₹1,25,000');
  });

  it('masks private phone numbers safely for unauthenticated views', () => {
    expect(maskPhoneNumber('+919823011223')).toBe('+91 98*** **223');
  });

  it('computes profile completeness and actionable nudges', () => {
    const incomplete = computeProfileCompleteness({
      hasPhoto: false,
      hasBio: false,
      skillsCount: 1,
      hasLocation: true,
      hasWage: true,
      hasToolsOrTransport: false,
      portfolioCount: 0,
      verificationLevel: 'level_1',
    });
    expect(incomplete.percentage).toBeLessThan(70);
    expect(incomplete.nudges.length).toBeGreaterThanOrEqual(3);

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

  it('calculates transparent Bharosa Score (0-100) with improvement tips', () => {
    const elite = calculateBharosaScore(
      {
        verification_level: 'level_3',
        jobs_completed_count: 50,
        rating_avg: 4.9,
        repeat_customers_count: 15,
        portfolio_count: 4,
        avg_response_minutes: 10,
        profile_completeness: 100,
      },
      2
    );
    expect(elite.score).toBe(100);
    expect(elite.breakdown.verification_pts).toBe(25);
    expect(elite.breakdown.jobs_pts).toBe(20);

    const starter = calculateBharosaScore(
      {
        verification_level: 'level_1',
        jobs_completed_count: 2,
        rating_avg: 4.0,
        repeat_customers_count: 0,
        portfolio_count: 0,
        avg_response_minutes: 45,
        profile_completeness: 45,
      },
      0
    );
    expect(starter.score).toBeLessThan(55);
    expect(starter.tips.length).toBeGreaterThanOrEqual(3);
  });

  it('flags spam/PII and abuse terms in review moderation', () => {
    expect(moderateReviewText('Clean wiring work and punctual arrival.')).toBe('clean');
    expect(moderateReviewText('Call me at 9823011223 for cheap rates')).toBe('flagged_spam');
    expect(moderateReviewText('Total fraudster behavior on site')).toBe('flagged_abuse');
  });

  it('enforces sliding-window rate limits cleanly', () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(false);
  });
});
