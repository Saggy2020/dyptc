import { haversineDistanceKm } from '@/lib/utils';
import type { WorkerWithDistance } from '@/lib/services/workers-service';
import type { AvailabilityStatus, LanguageCode, VerificationLevel } from '@/types/domain';

export type DiscoverSortMode =
  | 'best_match'
  | 'nearest'
  | 'highest_rated'
  | 'most_experienced'
  | 'recently_active';

export interface DiscoverFilterState {
  query: string;
  occupation: string;
  city: string;
  pincode: string;
  minExp: number;
  maxWage: number;
  minRating: number;
  availability: AvailabilityStatus | 'all';
  verification: VerificationLevel | 'all';
  language: LanguageCode | 'all';
  radiusKm: number;
  hasPortfolio: boolean;
  hasOwnTools: boolean;
  hasOwnTransport: boolean;
  savedOnly: boolean;
  savedIds: string[];
  userLocation: { lat: number; lng: number } | null;
  sortBy: DiscoverSortMode;
}

const VERIFICATION_RANK: Readonly<Record<VerificationLevel, number>> = {
  level_0: 0,
  level_1: 1,
  level_2: 2,
  level_3: 3,
};

/**
 * Filter and sort worker profiles client-side for responsive low-latency discovery.
 */
export function filterAndSortWorkers(
  workers: WorkerWithDistance[],
  state: DiscoverFilterState
): WorkerWithDistance[] {
  const q = state.query.trim().toLowerCase();
  const list: WorkerWithDistance[] = [];

  for (const w of workers) {
    if (state.occupation !== 'all' && w.occupation_slug !== state.occupation) continue;
    if (state.city !== 'all' && w.city !== state.city) continue;
    if (state.pincode && !w.pincode.startsWith(state.pincode.trim())) continue;
    if (state.minExp > 0 && w.years_experience < state.minExp) continue;
    if (state.maxWage < 2000 && w.expected_wage_min > state.maxWage) continue;
    if (state.minRating > 0 && w.rating_avg < state.minRating) continue;
    if (state.availability !== 'all' && w.availability !== state.availability) continue;
    if (
      state.verification !== 'all' &&
      VERIFICATION_RANK[w.verification_level] < VERIFICATION_RANK[state.verification]
    ) {
      continue;
    }
    if (state.language !== 'all' && !w.languages_spoken.includes(state.language)) continue;
    if (state.hasPortfolio && w.portfolio_count < 1) continue;
    if (state.hasOwnTools && !w.has_own_tools) continue;
    if (state.hasOwnTransport && !w.has_own_transport) continue;
    if (state.savedOnly && !state.savedIds.includes(w.id)) continue;

    if (q) {
      const hay = [
        w.full_name,
        w.worker_id,
        w.occupation_en,
        w.occupation_hi,
        w.occupation_mr,
        w.city,
        w.area,
        w.pincode,
        ...w.skills,
        ...w.specialisations,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) continue;
    }

    const distanceKm = state.userLocation
      ? haversineDistanceKm(state.userLocation.lat, state.userLocation.lng, w.latitude, w.longitude)
      : w.distanceKm;

    if (state.userLocation && distanceKm !== null && distanceKm > state.radiusKm) continue;
    list.push({ ...w, distanceKm });
  }

  list.sort((a, b) => {
    if (state.sortBy === 'nearest') {
      if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
      return b.matchScore - a.matchScore;
    }
    if (state.sortBy === 'highest_rated') return b.rating_avg - a.rating_avg;
    if (state.sortBy === 'most_experienced') return b.years_experience - a.years_experience;
    if (state.sortBy === 'recently_active') {
      return new Date(b.last_active_at).getTime() - new Date(a.last_active_at).getTime();
    }
    return b.matchScore - a.matchScore;
  });

  return list;
}
