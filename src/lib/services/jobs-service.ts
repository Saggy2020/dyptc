import { OCCUPATIONS_SEED } from '@/data/seed';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { haversineDistanceKm } from '@/lib/utils';
import type {
  ApplicationSeed,
  ApplicationStatus,
  ChatMessageSeed,
  DirectRequestSeed,
  DirectRequestStatus,
  JobSeed,
  JobStatus,
  LanguageCode,
  NotificationSeed,
  SessionUser,
  UrgencyLevel,
} from '@/types/domain';

export interface JobSearchFilters {
  q?: string;
  occupation?: string;
  city?: string;
  urgency?: UrgencyLevel | 'all';
  status?: JobStatus | 'all';
  lat?: number;
  lng?: number;
  radiusKm?: number;
}

export interface JobWithMeta extends JobSeed {
  distanceKm: number | null;
  matchReason?: string;
}

export function listJobs(filters: JobSearchFilters, workerForMatch?: { occupation_slug: string; skills: string[]; city: string; latitude: number; longitude: number } | null): JobWithMeta[] {
  const store = getDemoStore();
  const q = (filters.q ?? '').trim().toLowerCase();
  const city = (filters.city ?? '').trim().toLowerCase();

  const out: JobWithMeta[] = [];

  for (const job of store.jobs) {
    if (filters.status && filters.status !== 'all' && job.status !== filters.status) continue;
    if (filters.occupation && filters.occupation !== 'all' && job.occupation_slug !== filters.occupation) continue;
    if (city && city !== 'all' && !job.city.toLowerCase().includes(city)) continue;
    if (filters.urgency && filters.urgency !== 'all' && job.urgency !== filters.urgency) continue;

    if (q) {
      const hay = [job.title, job.category, job.description, job.city, job.area, ...job.required_skills]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) continue;
    }

    const refLat = filters.lat ?? workerForMatch?.latitude;
    const refLng = filters.lng ?? workerForMatch?.longitude;
    const distanceKm =
      typeof refLat === 'number' && typeof refLng === 'number'
        ? haversineDistanceKm(refLat, refLng, job.latitude, job.longitude)
        : null;

    if (filters.radiusKm && distanceKm !== null && distanceKm > filters.radiusKm) continue;

    let matchReason: string | undefined;
    if (workerForMatch) {
      const sameTrade = job.occupation_slug === workerForMatch.occupation_slug;
      const skillOverlap = job.required_skills.filter((s) =>
        workerForMatch.skills.some((ws) => ws.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(ws.toLowerCase()))
      );
      if (sameTrade || skillOverlap.length > 0) {
        const distPart = distanceKm !== null ? `, ${distanceKm} km away` : '';
        matchReason = `Matches your ${sameTrade ? 'trade' : 'skills'}${distPart}`;
      }
    }

    out.push({ ...job, distanceKm, matchReason });
  }

  out.sort((a, b) => {
    const scoreA = (a.matchReason ? 100 : 0) + (a.urgency === 'today' ? 30 : a.urgency === 'urgent' ? 15 : 0);
    const scoreB = (b.matchReason ? 100 : 0) + (b.urgency === 'today' ? 30 : b.urgency === 'urgent' ? 15 : 0);
    if (scoreA !== scoreB) return scoreB - scoreA;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return out;
}

export function createJobPost(
  session: SessionUser,
  input: {
    title: string;
    occupation_slug: string;
    required_skills: string[];
    description: string;
    workers_needed: number;
    city: string;
    area: string;
    pincode: string;
    budget_type: 'fixed' | 'range' | 'per_day';
    budget_min_inr: number;
    budget_max_inr: number;
    duration_label: string;
    start_date: string;
    urgency: UrgencyLevel;
    preferred_language: LanguageCode;
    site_photo_urls?: string[];
  }
): JobSeed {
  const store = getDemoStore();
  const occ = OCCUPATIONS_SEED.find((o) => o.slug === input.occupation_slug) ?? OCCUPATIONS_SEED[0]!;

  const cityCoords: Record<string, [number, number]> = {
    pune: [18.5204, 73.8567],
    mumbai: [19.076, 72.8777],
    nashik: [19.9975, 73.7898],
    delhi: [28.6139, 77.209],
    bengaluru: [12.9716, 77.5946],
    nagpur: [21.1458, 79.0882],
    jaipur: [26.9124, 75.7873],
  };
  const [lat, lng] = cityCoords[input.city.toLowerCase()] ?? [18.5204, 73.8567];

  const belowBenchmark =
    input.budget_type === 'per_day' && input.budget_min_inr < occ.min_daily_wage_inr;

  const job: JobSeed = {
    id: `job-${Date.now()}`,
    poster_user_id: session.id,
    poster_name: session.fullName,
    poster_is_business: session.role === 'contractor',
    occupation_slug: occ.slug,
    title: input.title,
    category: occ.category,
    required_skills: input.required_skills,
    description: input.description,
    workers_needed: input.workers_needed,
    workers_hired: 0,
    city: input.city,
    area: input.area,
    pincode: input.pincode,
    latitude: lat,
    longitude: lng,
    budget_type: input.budget_type,
    budget_min_inr: input.budget_min_inr,
    budget_max_inr: Math.max(input.budget_min_inr, input.budget_max_inr),
    duration_label: input.duration_label,
    start_date: input.start_date,
    urgency: input.urgency,
    preferred_language: input.preferred_language,
    status: 'open',
    site_photo_urls: input.site_photo_urls ?? [],
    below_benchmark_flag: belowBenchmark,
    applications_count: 0,
    created_at: new Date().toISOString(),
  };

  store.jobs.unshift(job);

  // Notify matching local workers
  const matchingWorkers = store.workers
    .filter((w) => w.occupation_slug === occ.slug && w.city.toLowerCase() === input.city.toLowerCase())
    .slice(0, 5);
  for (const w of matchingWorkers) {
    pushNotification({
      user_id: w.user_id,
      type: 'job_match',
      title: `New ${occ.name_en} job in ${input.area}`,
      body: `${input.title} • ${input.workers_needed} worker(s) needed.`,
      action_url: `/jobs/${job.id}`,
    });
  }

  return job;
}

export function pushNotification(input: {
  user_id: string;
  type: NotificationSeed['type'];
  title: string;
  body: string;
  action_url?: string;
}): NotificationSeed {
  const store = getDemoStore();
  const notif: NotificationSeed = {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    user_id: input.user_id,
    type: input.type,
    title: input.title,
    body: input.body,
    action_url: input.action_url,
    is_read: false,
    created_at: new Date().toISOString(),
  };
  store.notifications.unshift(notif);
  return notif;
}

export function applyToJob(
  session: SessionUser,
  input: { jobId: string; note?: string; proposedRateInr?: number }
): { ok: true; application: ApplicationSeed } | { ok: false; error: string } {
  const store = getDemoStore();
  const job = store.jobs.find((j) => j.id === input.jobId);
  if (!job) return { ok: false, error: 'Job not found' };
  if (job.status !== 'open') return { ok: false, error: 'This job is no longer accepting applications' };

  const worker = getOrCreateWorkerForSession(session);
  const dup = store.applications.find(
    (a) => a.job_id === job.id && a.worker_profile_id === worker.id
  );
  if (dup) return { ok: false, error: 'You have already applied to this job.' };

  const now = new Date().toISOString();
  const app: ApplicationSeed = {
    id: `app-${Date.now()}`,
    job_id: job.id,
    worker_profile_id: worker.id,
    worker_id_code: worker.worker_id,
    worker_name: worker.full_name,
    worker_occupation: worker.occupation_en,
    worker_bharosa_score: worker.bharosa_score,
    worker_rating: worker.rating_avg,
    status: 'applied',
    note: input.note,
    proposed_rate_inr: input.proposedRateInr,
    status_timeline: [
      {
        status: 'applied',
        at: now,
        note: input.proposedRateInr ? `Proposed ₹${input.proposedRateInr}` : '1-tap application',
      },
    ],
    completed_confirmed_by_worker: false,
    completed_confirmed_by_customer: false,
    created_at: now,
    updated_at: now,
  };

  store.applications.unshift(app);
  job.applications_count += 1;

  pushNotification({
    user_id: job.poster_user_id,
    type: 'application_update',
    title: `New applicant: ${worker.full_name}`,
    body: `Applied for "${job.title}" (Bharosa ${worker.bharosa_score}/100).`,
    action_url: `/jobs/${job.id}`,
  });

  return { ok: true, application: app };
}

export function transitionApplicationStatus(
  session: SessionUser,
  appId: string,
  nextStatus: ApplicationStatus,
  note?: string
): { ok: true; application: ApplicationSeed } | { ok: false; error: string } {
  const store = getDemoStore();
  const app = store.applications.find((a) => a.id === appId);
  if (!app) return { ok: false, error: 'Application not found' };

  const job = store.jobs.find((j) => j.id === app.job_id);
  if (!job) return { ok: false, error: 'Associated job not found' };

  const worker = store.workers.find((w) => w.id === app.worker_profile_id);
  const isPoster = job.poster_user_id === session.id;
  const isApplicant = worker?.user_id === session.id;

  if (nextStatus === 'withdrawn') {
    if (!isApplicant) return { ok: false, error: 'Only the applicant can withdraw' };
  } else if (!isPoster && session.role !== 'admin') {
    return { ok: false, error: 'Only the job poster can update applicant pipeline status' };
  }

  const prevStatus = app.status;
  app.status = nextStatus;
  app.updated_at = new Date().toISOString();
  app.status_timeline.push({
    status: nextStatus,
    at: app.updated_at,
    note: note || `Moved from ${prevStatus} to ${nextStatus}`,
  });

  // Update headcount tracking on multi-worker contractor jobs
  if (prevStatus !== 'hired' && nextStatus === 'hired') {
    job.workers_hired += 1;
    if (job.workers_hired >= job.workers_needed) {
      job.status = 'in_progress';
    }
  } else if (nextStatus === 'completed') {
    job.status = 'completed';
  }

  if (worker) {
    pushNotification({
      user_id: worker.user_id,
      type: 'application_update',
      title: `Application ${nextStatus.replace('_', ' ')}`,
      body: `Your application for "${job.title}" moved to ${nextStatus.replace('_', ' ')}.`,
      action_url: `/jobs/${job.id}`,
    });
  }

  return { ok: true, application: app };
}

export function createDirectHireRequest(
  session: SessionUser,
  input: {
    workerProfileId: string;
    title: string;
    description: string;
    city: string;
    area: string;
    proposedBudgetInr?: number;
    preferredDate?: string;
  }
): { ok: true; request: DirectRequestSeed } | { ok: false; error: string } {
  const store = getDemoStore();
  const worker = store.workers.find(
    (w) => w.id === input.workerProfileId || w.worker_id === input.workerProfileId
  );
  if (!worker) return { ok: false, error: 'Worker not found' };

  const now = new Date().toISOString();
  const dr: DirectRequestSeed = {
    id: `dr-${Date.now()}`,
    customer_user_id: session.id,
    customer_name: session.fullName,
    worker_profile_id: worker.id,
    worker_id_code: worker.worker_id,
    worker_name: worker.full_name,
    title: input.title,
    description: input.description,
    city: input.city,
    area: input.area,
    proposed_budget_inr: input.proposedBudgetInr,
    preferred_date: input.preferredDate,
    status: 'pending',
    completed_confirmed_by_worker: false,
    completed_confirmed_by_customer: false,
    created_at: now,
    updated_at: now,
  };

  store.directRequests.unshift(dr);

  pushNotification({
    user_id: worker.user_id,
    type: 'direct_request',
    title: `Direct Hire Enquiry from ${session.fullName}`,
    body: `${input.title} in ${input.area}, ${input.city}`,
    action_url: '/dashboard',
  });

  return { ok: true, request: dr };
}

export function transitionDirectRequestStatus(
  session: SessionUser,
  reqId: string,
  nextStatus: DirectRequestStatus
): { ok: true; request: DirectRequestSeed } | { ok: false; error: string } {
  const store = getDemoStore();
  const dr = store.directRequests.find((d) => d.id === reqId);
  if (!dr) return { ok: false, error: 'Direct request not found' };

  const worker = store.workers.find((w) => w.id === dr.worker_profile_id);
  const isWorker = worker?.user_id === session.id;
  const isCustomer = dr.customer_user_id === session.id;

  if (!isWorker && !isCustomer && session.role !== 'admin') {
    return { ok: false, error: 'Unauthorized' };
  }

  dr.status = nextStatus;
  dr.updated_at = new Date().toISOString();

  const notifyUser = isWorker ? dr.customer_user_id : worker?.user_id;
  if (notifyUser) {
    pushNotification({
      user_id: notifyUser,
      type: 'direct_request',
      title: `Enquiry ${nextStatus}`,
      body: `"${dr.title}" was marked ${nextStatus}.`,
      action_url: '/dashboard',
    });
  }

  return { ok: true, request: dr };
}

export function postChatMessage(
  session: SessionUser,
  input: {
    applicationId?: string;
    directRequestId?: string;
    body?: string;
    attachmentUrl?: string;
    attachmentType?: 'image' | 'voice_note';
  }
): { ok: true; message: ChatMessageSeed } | { ok: false; error: string } {
  const store = getDemoStore();
  let recipientUserId = '';

  if (input.applicationId) {
    const app = store.applications.find((a) => a.id === input.applicationId);
    if (!app) return { ok: false, error: 'Application thread not found' };
    const job = store.jobs.find((j) => j.id === app.job_id);
    const worker = store.workers.find((w) => w.id === app.worker_profile_id);
    if (!job || !worker) return { ok: false, error: 'Participants not found' };

    if (session.id === worker.user_id) {
      recipientUserId = job.poster_user_id;
    } else if (session.id === job.poster_user_id) {
      recipientUserId = worker.user_id;
    } else {
      return { ok: false, error: 'Not a participant in this thread' };
    }
  } else if (input.directRequestId) {
    const dr = store.directRequests.find((d) => d.id === input.directRequestId);
    if (!dr) return { ok: false, error: 'Direct enquiry thread not found' };
    const worker = store.workers.find((w) => w.id === dr.worker_profile_id);
    if (!worker) return { ok: false, error: 'Worker not found' };

    if (session.id === worker.user_id) {
      recipientUserId = dr.customer_user_id;
    } else if (session.id === dr.customer_user_id) {
      recipientUserId = worker.user_id;
    } else {
      return { ok: false, error: 'Not a participant in this thread' };
    }
  } else {
    return { ok: false, error: 'Missing applicationId or directRequestId' };
  }

  const msg: ChatMessageSeed = {
    id: `msg-${Date.now()}`,
    application_id: input.applicationId,
    direct_request_id: input.directRequestId,
    sender_user_id: session.id,
    sender_name: session.fullName,
    recipient_user_id: recipientUserId,
    body: input.body?.trim() || undefined,
    attachment_url: input.attachmentUrl,
    attachment_type: input.attachmentType,
    is_read: false,
    created_at: new Date().toISOString(),
  };

  store.messages.push(msg);

  pushNotification({
    user_id: recipientUserId,
    type: 'message_received',
    title: `Message from ${session.fullName}`,
    body:
      input.attachmentType === 'voice_note'
        ? 'Sent a voice note'
        : input.attachmentType === 'image'
        ? 'Shared a site photo'
        : (input.body ?? '').slice(0, 80),
    action_url: input.applicationId
      ? `/chat?applicationId=${input.applicationId}`
      : `/chat?directRequestId=${input.directRequestId}`,
  });

  return { ok: true, message: msg };
}
