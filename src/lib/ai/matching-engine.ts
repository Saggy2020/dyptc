import { haversineDistanceKm } from '@/lib/utils';
import type { JobSeed, WorkerSeed } from '@/types/domain';

export interface RankedWorkerMatch {
  worker: WorkerSeed;
  matchPercentage: number;
  distanceKm: number | null;
  explanation: string;
}

/**
 * Weighted multi-factor matching engine for "Best matches for this job":
 * Trade alignment (35%) + Skills overlap (20%) + Distance (20%) + Availability (10%) + Bharosa/Rating (15%).
 */
export function rankWorkersForJob(job: JobSeed, workers: WorkerSeed[]): RankedWorkerMatch[] {
  const ranked: RankedWorkerMatch[] = [];

  for (const w of workers) {
    let score = 0;
    const reasons: string[] = [];

    if (w.occupation_slug === job.occupation_slug) {
      score += 35;
      reasons.push(`${w.years_experience} yrs ${w.occupation_en}`);
    } else if (w.city.toLowerCase() === job.city.toLowerCase()) {
      score += 10;
    } else {
      continue;
    }

    const overlap = job.required_skills.filter((req) =>
      w.skills.some(
        (ws) =>
          ws.toLowerCase().includes(req.toLowerCase()) ||
          req.toLowerCase().includes(ws.toLowerCase())
      )
    );
    const skillPct =
      job.required_skills.length > 0 ? overlap.length / job.required_skills.length : 0.5;
    score += Math.round(skillPct * 20);
    const firstOverlap = overlap[0];
    if (firstOverlap) reasons.push(firstOverlap);

    const distKm = haversineDistanceKm(job.latitude, job.longitude, w.latitude, w.longitude);
    if (distKm <= 5) score += 20;
    else if (distKm <= 15) score += 16;
    else if (distKm <= 30) score += 10;
    else score += 3;
    if (distKm <= 40) reasons.push(`${distKm} km away`);

    if (w.availability === 'available_now') {
      score += 10;
      reasons.push('available now');
    } else if (w.availability === 'available_from_date') {
      score += 5;
    }

    score += Math.round((w.bharosa_score / 100) * 15);

    const matchPercentage = Math.min(99, Math.max(48, score));
    ranked.push({
      worker: w,
      matchPercentage,
      distanceKm: distKm,
      explanation: `${matchPercentage}% match: ${reasons.join(', ')}`,
    });
  }

  ranked.sort((a, b) => b.matchPercentage - a.matchPercentage);
  return ranked;
}
