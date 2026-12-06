import type { BharosaBreakdown, WorkerSeed } from '@/types/domain';

export function calculateBharosaScore(
  worker: Pick<
    WorkerSeed,
    | 'verification_level'
    | 'jobs_completed_count'
    | 'rating_avg'
    | 'repeat_customers_count'
    | 'portfolio_count'
    | 'avg_response_minutes'
    | 'profile_completeness'
  >,
  verifiedPortfolioCount = 0
): { score: number; breakdown: BharosaBreakdown; tips: string[] } {
  const verification_pts =
    worker.verification_level === 'level_3'
      ? 25
      : worker.verification_level === 'level_2'
      ? 18
      : worker.verification_level === 'level_1'
      ? 10
      : 0;

  const jobs_pts = Math.min(20, Math.round((worker.jobs_completed_count / 40) * 20));
  const rating_pts =
    worker.rating_avg > 0 ? Math.round((worker.rating_avg / 5) * 20) : 10;
  const repeat_customers_pts = Math.min(
    10,
    Math.round((worker.repeat_customers_count / 12) * 10)
  );
  const portfolio_pts = Math.min(
    10,
    verifiedPortfolioCount * 3 + Math.min(4, worker.portfolio_count)
  );
  const response_pts =
    worker.avg_response_minutes <= 15 ? 10 : worker.avg_response_minutes <= 30 ? 7 : 4;
  const completeness_pts = Math.min(5, Math.round((worker.profile_completeness / 100) * 5));

  const score = Math.min(
    100,
    verification_pts +
      jobs_pts +
      rating_pts +
      repeat_customers_pts +
      portfolio_pts +
      response_pts +
      completeness_pts
  );

  const tips: string[] = [];
  if (worker.verification_level !== 'level_3') {
    tips.push(
      worker.verification_level === 'level_1'
        ? 'Complete Level 2 ID verification (+8 Bharosa pts)'
        : 'Get 1+ work project admin/customer-verified for Level 3 (+7 Bharosa pts)'
    );
  }
  if (portfolio_pts < 8) {
    tips.push('Upload before/after project photos to raise Portfolio points');
  }
  if (jobs_pts < 15) {
    tips.push('Confirm completed jobs with customers on KAAM-SETU to grow reputation');
  }
  if (response_pts < 10) {
    tips.push('Reply within 15 minutes to job enquiries for full Response Speed points');
  }

  return {
    score,
    breakdown: {
      verification_pts,
      jobs_pts,
      rating_pts,
      repeat_customers_pts,
      portfolio_pts,
      response_pts,
      completeness_pts,
    },
    tips,
  };
}
