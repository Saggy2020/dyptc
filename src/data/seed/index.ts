import { OCCUPATIONS_SEED } from './occupations';
import { WORKERS_SEED } from './workers';
import {
  CUSTOMERS_AND_ADMIN_SEED,
  JOBS_SEED,
  PORTFOLIO_PROJECTS_SEED,
  REVIEWS_SEED,
} from './jobs-and-customers';

export {
  OCCUPATIONS_SEED,
  WORKERS_SEED,
  CUSTOMERS_AND_ADMIN_SEED,
  JOBS_SEED,
  PORTFOLIO_PROJECTS_SEED,
  REVIEWS_SEED,
};

export function getPlatformImpactSummary() {
  const totalWorkers = WORKERS_SEED.length;
  const verifiedWorkers = WORKERS_SEED.filter(
    (w) => w.verification_level === 'level_2' || w.verification_level === 'level_3'
  ).length;
  const cities = Array.from(new Set(WORKERS_SEED.map((w) => w.city)));
  const trades = OCCUPATIONS_SEED.length;
  const avgBharosa =
    Math.round(
      (WORKERS_SEED.reduce((acc, w) => acc + w.bharosa_score, 0) / Math.max(1, totalWorkers)) * 10
    ) / 10;
  const totalJobsCompleted = WORKERS_SEED.reduce((acc, w) => acc + w.jobs_completed_count, 0);
  const voiceOnboardedCount = WORKERS_SEED.filter((w) => w.voice_onboarded).length;

  return {
    totalWorkers,
    verifiedWorkers,
    citiesCount: cities.length,
    cities,
    tradesCount: trades,
    activeJobsCount: JOBS_SEED.filter((j) => j.status === 'open').length,
    totalJobsCount: JOBS_SEED.length,
    avgBharosa,
    totalJobsCompleted,
    voiceOnboardedCount,
    avgTimeToShortlistMins: 18,
  };
}
