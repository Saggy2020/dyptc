import { OCCUPATIONS_SEED } from '@/data/seed';
import type { OccupationSeed } from '@/types/domain';

export const CITY_WAGE_MULTIPLIERS: Record<string, number> = {
  Pune: 1.0,
  Mumbai: 1.12,
  Bengaluru: 1.1,
  Delhi: 1.05,
  Nashik: 0.92,
  Nagpur: 0.9,
  Jaipur: 0.92,
};

export interface WageBenchmarkResult {
  occupation: OccupationSeed;
  city: string;
  multiplier: number;
  cityMinInr: number;
  cityRecommendedInr: number;
}

export interface WageFairnessAssessment extends WageBenchmarkResult {
  offeredWageInr: number;
  isUnderpaid: boolean;
  gapInr: number;
}

/**
 * Returns the regional cost-of-living daily wage multiplier for an Indian city.
 */
export function getCityWageMultiplier(city: string): number {
  const normalized = city.trim().toLowerCase();
  const match = Object.entries(CITY_WAGE_MULTIPLIERS).find(
    ([name]) => name.toLowerCase() === normalized
  );
  return match ? match[1] : 1.0;
}

/**
 * Computes minimum and recommended daily wage benchmarks (rounded to nearest ₹10)
 * for a given trade and Indian city.
 */
export function computeCityWageBenchmark(
  occupationSlug: string,
  city: string
): WageBenchmarkResult {
  const occupation =
    OCCUPATIONS_SEED.find((o) => o.slug === occupationSlug) ?? OCCUPATIONS_SEED[0]!;
  const multiplier = getCityWageMultiplier(city);
  const cityMinInr = Math.round((occupation.min_daily_wage_inr * multiplier) / 10) * 10;
  const cityRecommendedInr =
    Math.round((occupation.recommended_daily_wage_inr * multiplier) / 10) * 10;

  return {
    occupation,
    city: city.trim() || 'Pune',
    multiplier,
    cityMinInr,
    cityRecommendedInr,
  };
}

/**
 * Checks whether an offered daily wage meets the local statutory/market minimum benchmark.
 */
export function checkOfferedWageFairness(
  occupationSlug: string,
  city: string,
  offeredWageInr: number
): WageFairnessAssessment {
  const benchmark = computeCityWageBenchmark(occupationSlug, city);
  const validOffered = Number.isFinite(offeredWageInr) && offeredWageInr > 0 ? offeredWageInr : 0;
  const isUnderpaid = validOffered > 0 && validOffered < benchmark.cityMinInr;
  const gapInr = isUnderpaid ? benchmark.cityMinInr - validOffered : 0;

  return {
    ...benchmark,
    offeredWageInr: validOffered,
    isUnderpaid,
    gapInr,
  };
}
