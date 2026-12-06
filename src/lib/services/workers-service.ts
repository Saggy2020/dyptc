import { OCCUPATIONS_SEED } from '@/data/seed';
import { getDemoStore } from '@/lib/store/demo-store';
import { computeProfileCompleteness, haversineDistanceKm } from '@/lib/utils';
import type {
  AvailabilityStatus,
  LanguageCode,
  PortfolioProjectSeed,
  SessionUser,
  VerificationLevel,
  WorkType,
  WageUnit,
  WorkerSeed,
} from '@/types/domain';

export interface WorkerSearchParams {
  q?: string;
  occupation?: string;
  city?: string;
  pincode?: string;
  minExp?: number;
  maxWage?: number;
  minRating?: number;
  availability?: AvailabilityStatus | 'all';
  verification?: VerificationLevel | 'all';
  language?: LanguageCode | 'all';
  hasPortfolio?: boolean;
  hasOwnTools?: boolean;
  hasOwnTransport?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  sort?: 'best_match' | 'nearest' | 'highest_rated' | 'most_experienced' | 'recently_active';
}

export interface WorkerWithDistance extends WorkerSeed {
  distanceKm: number | null;
  matchScore: number;
}

const VERIFICATION_RANK: Record<VerificationLevel, number> = {
  level_0: 0,
  level_1: 1,
  level_2: 2,
  level_3: 3,
};

export function searchWorkers(params: WorkerSearchParams): WorkerWithDistance[] {
  const store = getDemoStore();
  const q = (params.q ?? '').trim().toLowerCase();
  const city = (params.city ?? '').trim().toLowerCase();
  const pincode = (params.pincode ?? '').trim();

  const results: WorkerWithDistance[] = [];

  for (const w of store.workers) {
    if (store.suspendedUserIds.includes(w.user_id)) continue;

    if (params.occupation && params.occupation !== 'all' && w.occupation_slug !== params.occupation) {
      continue;
    }

    if (city && city !== 'all' && !w.city.toLowerCase().includes(city) && !w.area.toLowerCase().includes(city)) {
      continue;
    }

    if (pincode && !w.pincode.startsWith(pincode)) {
      continue;
    }

    if (params.minExp && w.years_experience < params.minExp) {
      continue;
    }

    if (params.maxWage && w.expected_wage_min > params.maxWage) {
      continue;
    }

    if (params.minRating && w.rating_avg < params.minRating) {
      continue;
    }

    if (params.availability && params.availability !== 'all' && w.availability !== params.availability) {
      continue;
    }

    if (
      params.verification &&
      params.verification !== 'all' &&
      VERIFICATION_RANK[w.verification_level] < VERIFICATION_RANK[params.verification]
    ) {
      continue;
    }

    if (
      params.language &&
      params.language !== 'all' &&
      !w.languages_spoken.includes(params.language)
    ) {
      continue;
    }

    const projectCount =
      store.projects.filter((p) => p.worker_profile_id === w.id).length || w.portfolio_count;

    if (params.hasPortfolio && projectCount < 1) {
      continue;
    }

    if (params.hasOwnTools && !w.has_own_tools) {
      continue;
    }

    if (params.hasOwnTransport && !w.has_own_transport) {
      continue;
    }

    if (q) {
      const haystack = [
        w.full_name,
        w.worker_id,
        w.occupation_en,
        w.occupation_hi,
        w.occupation_mr,
        w.city,
        w.area,
        w.pincode,
        w.bio,
        ...w.skills,
        ...w.specialisations,
        ...w.tools_owned,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) {
        continue;
      }
    }

    const distanceKm =
      typeof params.lat === 'number' && typeof params.lng === 'number'
        ? haversineDistanceKm(params.lat, params.lng, w.latitude, w.longitude)
        : null;

    if (distanceKm !== null && params.radiusKm && distanceKm > params.radiusKm) {
      continue;
    }

    const availBonus = w.availability === 'available_now' ? 15 : w.availability === 'available_from_date' ? 6 : 0;
    const distBonus = distanceKm !== null ? Math.max(0, 20 - distanceKm * 0.5) : 10;
    const matchScore = Math.round(
      w.bharosa_score * 0.65 + w.rating_avg * 4 + availBonus + distBonus
    );

    results.push({
      ...w,
      portfolio_count: projectCount,
      distanceKm,
      matchScore,
    });
  }

  const sortBy = params.sort ?? 'best_match';
  results.sort((a, b) => {
    if (sortBy === 'nearest') {
      if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
      if (a.distanceKm !== null) return -1;
      if (b.distanceKm !== null) return 1;
      return b.matchScore - a.matchScore;
    }
    if (sortBy === 'highest_rated') {
      return b.rating_avg - a.rating_avg || b.reviews_count - a.reviews_count;
    }
    if (sortBy === 'most_experienced') {
      return b.years_experience - a.years_experience;
    }
    if (sortBy === 'recently_active') {
      return new Date(b.last_active_at).getTime() - new Date(a.last_active_at).getTime();
    }
    return b.matchScore - a.matchScore;
  });

  return results;
}

export function getWorkerDetails(workerIdOrProfileId: string) {
  const store = getDemoStore();
  const normalized = decodeURIComponent(workerIdOrProfileId).trim().toUpperCase();
  const worker = store.workers.find(
    (w) => w.worker_id.toUpperCase() === normalized || w.id.toUpperCase() === normalized
  );
  if (!worker) return null;

  const projects = store.projects.filter((p) => p.worker_profile_id === worker.id);
  const reviews = store.reviews.filter((r) => r.worker_profile_id === worker.id);
  const isSuspended = store.suspendedUserIds.includes(worker.user_id);
  const liveStatus: 'valid' | 'suspended' | 'unverified' = isSuspended
    ? 'suspended'
    : worker.verification_level === 'level_0'
    ? 'unverified'
    : 'valid';

  return {
    worker: {
      ...worker,
      portfolio_count: Math.max(worker.portfolio_count, projects.length),
    },
    projects,
    reviews,
    liveStatus,
    qrScansCount: store.qrScansCount[worker.id] ?? 0,
  };
}

/**
 * Enforce worker contact consent: unauthenticated viewers always see masked numbers;
 * authenticated users see the direct phone only if public visibility is consented or they share an active hire/owner/admin relationship.
 */
export function canViewWorkerPhone(worker: WorkerSeed, session: SessionUser | null): boolean {
  if (!session) return false;
  if (session.role === 'admin' || session.id === worker.user_id) return true;
  if (worker.show_phone_public) return true;

  const store = getDemoStore();
  const hasHiredApplication = store.applications.some((app) => {
    if (app.worker_profile_id !== worker.id) return false;
    if (app.status !== 'hired' && app.status !== 'completed') return false;
    const job = store.jobs.find((j) => j.id === app.job_id);
    return job?.poster_user_id === session.id;
  });
  if (hasHiredApplication) return true;

  return store.directRequests.some(
    (dr) =>
      dr.worker_profile_id === worker.id &&
      dr.customer_user_id === session.id &&
      (dr.status === 'accepted' || dr.status === 'completed')
  );
}

export function getOrCreateWorkerForSession(session: SessionUser): WorkerSeed {
  const store = getDemoStore();
  const existing = store.workers.find(
    (w) =>
      w.user_id === session.id ||
      (session.workerId && w.worker_id.toUpperCase() === session.workerId.toUpperCase())
  );
  if (existing) return existing;

  const occ = OCCUPATIONS_SEED[1] ?? OCCUPATIONS_SEED[0]!; // default Electrician
  const workerId = session.workerId ?? 'KS-MH-26-NEW001';
  const avatarSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="28" fill="#E85D04"/><text x="60" y="72" text-anchor="middle" font-family="system-ui, sans-serif" font-size="42" font-weight="700" fill="#FFFFFF">${session.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()}</text></svg>`;

  const created: WorkerSeed = {
    id: `wp-${Date.now()}`,
    user_id: session.id,
    worker_id: workerId,
    full_name: session.fullName,
    phone: session.phone ?? '+919800000000',
    email: session.email ?? 'worker@demo.kaamsetu.in',
    avatar_url: `data:image/svg+xml;utf8,${encodeURIComponent(avatarSvg)}`,
    occupation_slug: occ.slug,
    occupation_en: occ.name_en,
    occupation_hi: occ.name_hi,
    occupation_mr: occ.name_mr,
    skills: ['House Wiring', 'Maintenance'],
    specialisations: [],
    years_experience: 2,
    languages_spoken: [session.preferredLanguage],
    state_code: 'MH',
    city: session.city ?? 'Pune',
    area: 'Shivajinagar',
    pincode: '411005',
    latitude: 18.5308,
    longitude: 73.8475,
    service_radius_km: 15,
    availability: 'available_now',
    preferred_work_types: ['daily_wage', 'per_project'],
    expected_wage_min: 700,
    expected_wage_max: 950,
    wage_unit: 'per_day',
    tools_owned: [],
    has_own_tools: false,
    has_own_transport: false,
    show_phone_public: false,
    show_exact_location: false,
    bio: `${session.fullName} — skilled professional on KAAM-SETU.`,
    bio_hi: `${session.fullName} — काम-सेतु के कुशल कारीगर।`,
    bio_mr: `${session.fullName} — काम-सेतूचे कुशल कारागीर.`,
    verification_level: 'level_1',
    bharosa_score: 48,
    bharosa_breakdown: {
      verification_pts: 10,
      jobs_pts: 4,
      rating_pts: 16,
      repeat_customers_pts: 4,
      portfolio_pts: 4,
      response_pts: 7,
      completeness_pts: 3,
    },
    rating_avg: 4.5,
    reviews_count: 0,
    jobs_completed_count: 0,
    repeat_customers_count: 0,
    portfolio_count: 0,
    avg_response_minutes: 25,
    profile_completeness: 55,
    badges: ['Phone Verified'],
    voice_onboarded: false,
    last_active_at: new Date().toISOString(),
  };

  store.workers.unshift(created);
  return created;
}

export interface UpdateWorkerProfileInput {
  full_name: string;
  avatar_url?: string;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  occupation_slug: string;
  custom_occupation?: string;
  skills: string[];
  specialisations: string[];
  years_experience: number;
  languages_spoken: LanguageCode[];
  city: string;
  area: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
  service_radius_km: number;
  availability: AvailabilityStatus;
  available_from_date?: string;
  preferred_work_types: WorkType[];
  expected_wage_min: number;
  expected_wage_max: number;
  wage_unit: WageUnit;
  tools_owned: string[];
  has_own_transport: boolean;
  phone?: string;
  show_phone_public: boolean;
  show_exact_location: boolean;
  bio: string;
}

export function updateWorkerForSession(
  session: SessionUser,
  input: UpdateWorkerProfileInput
): WorkerSeed {
  const store = getDemoStore();
  const worker = getOrCreateWorkerForSession(session);
  const occ = OCCUPATIONS_SEED.find((o) => o.slug === input.occupation_slug) ?? OCCUPATIONS_SEED[0]!;

  const projectsCount = store.projects.filter((p) => p.worker_profile_id === worker.id).length;
  const completeness = computeProfileCompleteness({
    hasPhoto: Boolean(input.avatar_url || worker.avatar_url),
    hasBio: input.bio.trim().length >= 15,
    skillsCount: input.skills.length,
    hasLocation: Boolean(input.city && input.area && input.pincode),
    hasWage: input.expected_wage_min > 0,
    hasToolsOrTransport: input.tools_owned.length > 0 || input.has_own_transport,
    portfolioCount: Math.max(worker.portfolio_count, projectsCount),
    verificationLevel: worker.verification_level,
  });

  const idx = store.workers.findIndex((w) => w.id === worker.id);
  const updated: WorkerSeed = {
    ...worker,
    full_name: input.full_name,
    avatar_url: input.avatar_url || worker.avatar_url,
    age: input.age,
    gender: input.gender,
    occupation_slug: occ.slug,
    occupation_en: input.custom_occupation?.trim() || occ.name_en,
    occupation_hi: input.custom_occupation?.trim() || occ.name_hi,
    occupation_mr: input.custom_occupation?.trim() || occ.name_mr,
    skills: input.skills,
    specialisations: input.specialisations,
    years_experience: input.years_experience,
    languages_spoken: input.languages_spoken.length ? input.languages_spoken : ['hi'],
    city: input.city,
    area: input.area,
    pincode: input.pincode,
    latitude: input.latitude ?? worker.latitude,
    longitude: input.longitude ?? worker.longitude,
    service_radius_km: input.service_radius_km,
    availability: input.availability,
    available_from_date: input.available_from_date,
    preferred_work_types: input.preferred_work_types.length
      ? input.preferred_work_types
      : ['daily_wage'],
    expected_wage_min: input.expected_wage_min,
    expected_wage_max: Math.max(input.expected_wage_min, input.expected_wage_max),
    wage_unit: input.wage_unit,
    tools_owned: input.tools_owned,
    has_own_tools: input.tools_owned.length > 0,
    has_own_transport: input.has_own_transport,
    phone: input.phone || worker.phone,
    show_phone_public: input.show_phone_public,
    show_exact_location: input.show_exact_location,
    bio: input.bio,
    profile_completeness: completeness.percentage,
    last_active_at: new Date().toISOString(),
  };

  if (idx >= 0) {
    store.workers[idx] = updated;
  }
  return updated;
}

export function checkDuplicateMediaHash(hash: string): boolean {
  if (!hash) return false;
  const store = getDemoStore();
  return store.projects.some((p) =>
    p.media.some((m) => (m as { file_hash_sha256?: string }).file_hash_sha256 === hash)
  );
}

export function addPortfolioProjectForSession(
  session: SessionUser,
  payload: {
    title: string;
    category: string;
    description: string;
    project_date: string;
    location_area: string;
    duration_label: string;
    approx_value_inr?: number;
    materials_tools_used: string[];
    client_or_contractor_name?: string;
    media: Array<{
      media_kind: 'image' | 'video';
      url: string;
      is_before_image: boolean;
      is_after_image: boolean;
      caption: string;
      file_hash_sha256?: string;
      has_exif?: boolean;
    }>;
  }
): { project: PortfolioProjectSeed; duplicateFlagged: boolean; exifWarning: boolean } {
  const store = getDemoStore();
  const worker = getOrCreateWorkerForSession(session);

  let duplicateFlagged = false;
  let exifWarning = false;

  const mediaItems = payload.media.map((m, idx) => {
    const isDuplicate = m.file_hash_sha256 ? checkDuplicateMediaHash(m.file_hash_sha256) : false;
    if (isDuplicate) duplicateFlagged = true;
    const missingExif = m.media_kind === 'image' && m.has_exif === false;
    if (missingExif) exifWarning = true;

    const authenticity_flag: 'ok' | 'duplicate_hash' | 'missing_exif_stock_risk' = isDuplicate
      ? 'duplicate_hash'
      : missingExif
      ? 'missing_exif_stock_risk'
      : 'ok';

    return {
      id: `pm-${Date.now()}-${idx}`,
      media_kind: m.media_kind,
      url: m.url,
      is_before_image: m.is_before_image,
      is_after_image: m.is_after_image,
      caption: m.caption || payload.title,
      authenticity_flag,
      file_hash_sha256: m.file_hash_sha256,
    };
  });

  const hasBefore = mediaItems.some((m) => m.is_before_image);
  const hasAfter = mediaItems.some((m) => m.is_after_image);

  const project: PortfolioProjectSeed = {
    id: `proj-${Date.now()}`,
    worker_profile_id: worker.id,
    title: payload.title,
    title_hi: payload.title,
    title_mr: payload.title,
    category: payload.category,
    description: payload.description,
    project_date: payload.project_date,
    location_area: payload.location_area,
    duration_label: payload.duration_label,
    approx_value_inr: payload.approx_value_inr ?? 0,
    materials_tools_used: payload.materials_tools_used,
    client_or_contractor_name: payload.client_or_contractor_name,
    verification_state: 'unverified',
    ai_assisted: false,
    has_before_after: hasBefore && hasAfter,
    media: mediaItems,
  };

  store.projects.unshift(project);

  // Update worker portfolio count and completeness
  const idx = store.workers.findIndex((w) => w.id === worker.id);
  const currentWorker = idx >= 0 ? store.workers[idx] : undefined;
  if (idx >= 0 && currentWorker) {
    const wProjects = store.projects.filter((p) => p.worker_profile_id === worker.id).length;
    const comp = computeProfileCompleteness({
      hasPhoto: Boolean(worker.avatar_url),
      hasBio: worker.bio.length >= 15,
      skillsCount: worker.skills.length,
      hasLocation: true,
      hasWage: true,
      hasToolsOrTransport: worker.has_own_tools || worker.has_own_transport,
      portfolioCount: Math.max(worker.portfolio_count, wProjects),
      verificationLevel: worker.verification_level,
    });
    store.workers[idx] = {
      ...currentWorker,
      portfolio_count: Math.max(worker.portfolio_count + 1, wProjects),
      profile_completeness: comp.percentage,
    };
  }

  return { project, duplicateFlagged, exifWarning };
}
