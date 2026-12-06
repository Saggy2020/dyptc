import { pushNotification } from '@/lib/services/jobs-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { calculateBharosaScore } from '@/lib/trust/bharosa-engine';
import type {
  IdDocType,
  ModerationReportSeed,
  ReportReason,
  ReportStatus,
  ReviewSeed,
  SessionUser,
  VerificationLevel,
  VerificationSubmissionSeed,
} from '@/types/domain';

export function recalculateWorkerBharosa(workerProfileId: string) {
  const store = getDemoStore();
  const worker = store.workers.find((w) => w.id === workerProfileId);
  if (!worker) return null;

  const verifiedProjects = store.projects.filter(
    (p) => p.worker_profile_id === worker.id && p.verification_state !== 'unverified'
  ).length;

  const { score, breakdown, tips } = calculateBharosaScore(worker, verifiedProjects);
  worker.bharosa_score = score;
  worker.bharosa_breakdown = breakdown;
  return { score, breakdown, tips };
}

function logAudit(
  actor: SessionUser,
  action: string,
  entityType: string,
  entityId: string,
  summary: string
) {
  const store = getDemoStore();
  store.auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    actor_user_id: actor.id,
    actor_name: actor.fullName,
    action,
    entity_type: entityType,
    entity_id: entityId,
    summary,
    created_at: new Date().toISOString(),
  });
}

export function submitVerificationRequest(
  session: SessionUser,
  input: {
    target_level: 'level_2' | 'level_3';
    doc_type: IdDocType;
    identifier_input: string;
    submitted_notes: string;
  }
): { ok: true; submission: VerificationSubmissionSeed } | { ok: false; error: string } {
  const store = getDemoStore();
  const worker = getOrCreateWorkerForSession(session);

  // Strict privacy safeguard: NEVER accept/store full 12-digit Aadhaar numbers
  const digitsOnly = input.identifier_input.replace(/\D/g, '');
  if (input.doc_type === 'aadhaar_last4') {
    if (digitsOnly.length !== 4) {
      return {
        ok: false,
        error:
          'Security rule: Enter ONLY the last 4 digits of Aadhaar (never your full 12-digit Aadhaar number).',
      };
    }
  }

  const masked =
    input.doc_type === 'aadhaar_last4'
      ? `XXXX-XXXX-${digitsOnly}`
      : `${input.doc_type.toUpperCase()}-${input.identifier_input.trim().slice(-4).toUpperCase()}`;

  const submission: VerificationSubmissionSeed = {
    id: `ver-${Date.now()}`,
    worker_profile_id: worker.id,
    worker_id_code: worker.worker_id,
    worker_name: worker.full_name,
    target_level: input.target_level,
    status: 'pending',
    doc_type: input.doc_type,
    masked_identifier: masked,
    submitted_notes: input.submitted_notes,
    ekyc_provider: 'manual_admin_mock_digilocker',
    created_at: new Date().toISOString(),
  };

  store.verifications.unshift(submission);

  // Notify admin
  const admin = store.customers.find((c) => c.role === 'admin');
  if (admin) {
    pushNotification({
      user_id: admin.user_id,
      type: 'verification_update',
      title: `New ${input.target_level.toUpperCase()} Verification Request`,
      body: `${worker.full_name} (${worker.worker_id}) submitted ${input.doc_type} for review.`,
      action_url: '/admin',
    });
  }

  return { ok: true, submission };
}

export function reviewVerificationSubmission(
  adminSession: SessionUser,
  verificationId: string,
  decision: 'approved' | 'rejected',
  reason: string
): { ok: true; submission: VerificationSubmissionSeed } | { ok: false; error: string } {
  const store = getDemoStore();
  const sub = store.verifications.find((v) => v.id === verificationId);
  if (!sub) return { ok: false, error: 'Verification submission not found' };

  sub.status = decision;
  sub.decision_reason = reason;
  sub.reviewed_at = new Date().toISOString();

  const worker = store.workers.find((w) => w.id === sub.worker_profile_id);
  if (worker && decision === 'approved') {
    const order: Record<VerificationLevel, number> = {
      level_0: 0,
      level_1: 1,
      level_2: 2,
      level_3: 3,
    };
    if (order[sub.target_level] > order[worker.verification_level]) {
      worker.verification_level = sub.target_level;
    }
    if (!worker.badges.includes('ID Verified')) {
      worker.badges.push('ID Verified');
    }
    recalculateWorkerBharosa(worker.id);
  }

  if (worker) {
    pushNotification({
      user_id: worker.user_id,
      type: 'verification_update',
      title: `Verification ${decision === 'approved' ? 'Approved' : 'Rejected'}`,
      body: `${sub.target_level.toUpperCase()} review: ${reason}`,
      action_url: `/worker/${worker.worker_id}`,
    });
  }

  logAudit(
    adminSession,
    `verification_${decision}`,
    'verification',
    sub.id,
    `${decision.toUpperCase()} ${sub.target_level} for ${sub.worker_id_code}: ${reason}`
  );

  return { ok: true, submission: sub };
}

export function reviewPortfolioVerification(
  adminSession: SessionUser,
  projectId: string,
  state: 'admin_verified' | 'customer_confirmed' | 'unverified'
) {
  const store = getDemoStore();
  const project = store.projects.find((p) => p.id === projectId);
  if (!project) return { ok: false as const, error: 'Project not found' };

  project.verification_state = state;
  const worker = store.workers.find((w) => w.id === project.worker_profile_id);
  if (worker && state === 'admin_verified') {
    worker.verification_level = 'level_3';
    recalculateWorkerBharosa(worker.id);
    pushNotification({
      user_id: worker.user_id,
      type: 'verification_update',
      title: 'Portfolio Work Verified (Level 3)',
      body: `Your project "${project.title}" was verified!`,
      action_url: `/worker/${worker.worker_id}`,
    });
  }

  logAudit(
    adminSession,
    'portfolio_verification_updated',
    'portfolio_project',
    project.id,
    `Set portfolio project "${project.title}" to ${state}`
  );

  return { ok: true as const, project };
}

export function confirmJobCompletion(
  session: SessionUser,
  input: { applicationId?: string; directRequestId?: string }
):
  | { ok: true; dualConfirmed: boolean; workerProfileId: string }
  | { ok: false; error: string } {
  const store = getDemoStore();

  if (input.applicationId) {
    const app = store.applications.find((a) => a.id === input.applicationId);
    if (!app) return { ok: false, error: 'Application not found' };
    const job = store.jobs.find((j) => j.id === app.job_id);
    const worker = store.workers.find((w) => w.id === app.worker_profile_id);
    if (!job || !worker) return { ok: false, error: 'Job or worker not found' };

    const isWorker = worker.user_id === session.id;
    const isCustomer = job.poster_user_id === session.id;
    if (!isWorker && !isCustomer) return { ok: false, error: 'Unauthorized' };

    const wasDual = app.completed_confirmed_by_worker && app.completed_confirmed_by_customer;
    if (isWorker) app.completed_confirmed_by_worker = true;
    if (isCustomer) app.completed_confirmed_by_customer = true;

    const nowDual = app.completed_confirmed_by_worker && app.completed_confirmed_by_customer;
    if (nowDual && !wasDual) {
      app.status = 'completed';
      app.updated_at = new Date().toISOString();
      app.status_timeline.push({
        status: 'completed',
        at: app.updated_at,
        note: 'Dual-confirmed by both worker and customer',
      });
      worker.jobs_completed_count += 1;
      recalculateWorkerBharosa(worker.id);
      store.earnings.unshift({
        id: `earn-conf-${Date.now()}`,
        worker_profile_id: worker.id,
        title: job.title,
        client_name: job.poster_name,
        amount_inr: app.proposed_rate_inr ?? job.budget_min_inr,
        date: new Date().toISOString().slice(0, 10),
        source: 'platform_confirmed',
      });
      store.workHistory.unshift({
        id: `wh-${Date.now()}`,
        worker_profile_id: worker.id,
        job_title: job.title,
        employer_name: job.poster_name,
        city: job.city,
        area: job.area,
        start_date: job.start_date,
        end_date: new Date().toISOString().slice(0, 10),
        duration_days: 2,
        wage_paid_inr: app.proposed_rate_inr ?? job.budget_min_inr,
        is_platform_confirmed: true,
        certificate_code: `CERT-KS-26-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      });
      pushNotification({
        user_id: job.poster_user_id,
        type: 'review_received',
        title: 'Completion Confirmed — Leave a Review',
        body: `Both sides confirmed "${job.title}". You can now leave a verified review.`,
        action_url: '/reviews',
      });
    }
    return { ok: true, dualConfirmed: nowDual, workerProfileId: worker.id };
  }

  if (input.directRequestId) {
    const dr = store.directRequests.find((d) => d.id === input.directRequestId);
    if (!dr) return { ok: false, error: 'Direct enquiry not found' };
    const worker = store.workers.find((w) => w.id === dr.worker_profile_id);
    if (!worker) return { ok: false, error: 'Worker not found' };

    const isWorker = worker.user_id === session.id;
    const isCustomer = dr.customer_user_id === session.id;
    if (!isWorker && !isCustomer) return { ok: false, error: 'Unauthorized' };

    const wasDual = dr.completed_confirmed_by_worker && dr.completed_confirmed_by_customer;
    if (isWorker) dr.completed_confirmed_by_worker = true;
    if (isCustomer) dr.completed_confirmed_by_customer = true;

    const nowDual = dr.completed_confirmed_by_worker && dr.completed_confirmed_by_customer;
    if (nowDual && !wasDual) {
      dr.status = 'completed';
      dr.updated_at = new Date().toISOString();
      worker.jobs_completed_count += 1;
      recalculateWorkerBharosa(worker.id);
    }
    return { ok: true, dualConfirmed: nowDual, workerProfileId: worker.id };
  }

  return { ok: false, error: 'Provide applicationId or directRequestId' };
}

export function moderateReviewText(comment: string): 'clean' | 'flagged_spam' | 'flagged_abuse' {
  const lower = comment.toLowerCase();
  const abuseTerms = ['scam', 'idiot', 'fraudster', 'cheat', 'bastard'];
  if (abuseTerms.some((t) => lower.includes(t))) {
    return 'flagged_abuse';
  }
  const hasPhonePii = /\b[6-9]\d{9}\b/.test(comment) || /http(s)?:\/\//i.test(comment);
  if (hasPhonePii) {
    return 'flagged_spam';
  }
  return 'clean';
}

export function submitVerifiedReview(
  session: SessionUser,
  input: {
    applicationId?: string;
    directRequestId?: string;
    quality: number;
    punctuality: number;
    behaviour: number;
    safety: number;
    value_for_money: number;
    comment: string;
    photo_urls?: string[];
  }
): { ok: true; review: ReviewSeed } | { ok: false; error: string } {
  const store = getDemoStore();
  let workerProfileId = '';
  let jobTitle = '';

  if (input.applicationId) {
    const app = store.applications.find((a) => a.id === input.applicationId);
    if (!app) return { ok: false, error: 'Application not found' };
    const job = store.jobs.find((j) => j.id === app.job_id);
    if (!job || job.poster_user_id !== session.id) {
      return { ok: false, error: 'Only the hiring customer can review this job' };
    }
    if (!app.completed_confirmed_by_worker || !app.completed_confirmed_by_customer) {
      return {
        ok: false,
        error:
          'Anti-fake-review rule: Both worker and customer must confirm job completion before reviewing.',
      };
    }
    if (store.reviews.some((r) => r.application_id === app.id)) {
      return { ok: false, error: 'Only one review is allowed per confirmed job.' };
    }
    workerProfileId = app.worker_profile_id;
    jobTitle = job.title;
  } else if (input.directRequestId) {
    const dr = store.directRequests.find((d) => d.id === input.directRequestId);
    if (!dr || dr.customer_user_id !== session.id) {
      return { ok: false, error: 'Direct request not found or unauthorized' };
    }
    if (!dr.completed_confirmed_by_worker || !dr.completed_confirmed_by_customer) {
      return {
        ok: false,
        error: 'Both sides must confirm completion before leaving a review.',
      };
    }
    if (store.reviews.some((r) => r.direct_request_id === dr.id)) {
      return { ok: false, error: 'Review already submitted for this hire.' };
    }
    workerProfileId = dr.worker_profile_id;
    jobTitle = dr.title;
  } else {
    return { ok: false, error: 'applicationId or directRequestId required' };
  }

  const overall =
    Math.round(
      ((input.quality +
        input.punctuality +
        input.behaviour +
        input.safety +
        input.value_for_money) /
        5) *
        10
    ) / 10;

  const modStatus = moderateReviewText(input.comment);

  const review: ReviewSeed = {
    id: `rev-${Date.now()}`,
    worker_profile_id: workerProfileId,
    reviewer_user_id: session.id,
    reviewer_name: session.fullName,
    reviewer_city: session.city ?? 'India',
    application_id: input.applicationId,
    direct_request_id: input.directRequestId,
    job_title: jobTitle,
    overall_rating: overall,
    quality: input.quality,
    punctuality: input.punctuality,
    behaviour: input.behaviour,
    safety: input.safety,
    value_for_money: input.value_for_money,
    comment: input.comment,
    photo_urls: input.photo_urls ?? [],
    ai_moderation_status: modStatus,
    created_at: new Date().toISOString(),
  };

  store.reviews.unshift(review);

  const worker = store.workers.find((w) => w.id === workerProfileId);
  if (worker) {
    const totalCount = worker.reviews_count + 1;
    worker.rating_avg =
      Math.round(((worker.rating_avg * worker.reviews_count + overall) / totalCount) * 10) / 10;
    worker.reviews_count = totalCount;
    recalculateWorkerBharosa(worker.id);
    pushNotification({
      user_id: worker.user_id,
      type: 'review_received',
      title: `New ${overall.toFixed(1)}★ Review Received!`,
      body: `${session.fullName} reviewed "${jobTitle}".`,
      action_url: `/worker/${worker.worker_id}`,
    });
  }

  return { ok: true, review };
}

export function replyToReview(
  session: SessionUser,
  reviewId: string,
  replyText: string
): { ok: true; review: ReviewSeed } | { ok: false; error: string } {
  const store = getDemoStore();
  const review = store.reviews.find((r) => r.id === reviewId);
  if (!review) return { ok: false, error: 'Review not found' };

  const worker = store.workers.find((w) => w.id === review.worker_profile_id);
  if (!worker || worker.user_id !== session.id) {
    return { ok: false, error: 'Only the reviewed worker can reply' };
  }
  if (review.worker_reply) {
    return { ok: false, error: 'Workers can reply only once per review.' };
  }

  review.worker_reply = replyText.trim();
  review.worker_replied_at = new Date().toISOString();
  return { ok: true, review };
}

export function submitAbuseReport(
  session: SessionUser,
  input: {
    reportedUserId?: string;
    reportedWorkerIdCode?: string;
    reportedJobId?: string;
    targetLabel: string;
    reason: ReportReason;
    details: string;
  }
): ModerationReportSeed {
  const store = getDemoStore();
  const now = new Date().toISOString();
  const report: ModerationReportSeed = {
    id: `rep-${Date.now()}`,
    reporter_user_id: session.id,
    reporter_name: session.fullName,
    reported_user_id: input.reportedUserId,
    reported_worker_id_code: input.reportedWorkerIdCode,
    reported_job_id: input.reportedJobId,
    target_label: input.targetLabel,
    reason: input.reason,
    details: input.details,
    status: 'open',
    created_at: now,
    updated_at: now,
  };
  store.reports.unshift(report);
  return report;
}

export function resolveModerationReport(
  adminSession: SessionUser,
  reportId: string,
  status: ReportStatus,
  resolutionNote: string,
  suspendReportedUser = false
) {
  const store = getDemoStore();
  const report = store.reports.find((r) => r.id === reportId);
  if (!report) return { ok: false as const, error: 'Report not found' };

  report.status = status;
  report.resolution_note = resolutionNote;
  report.updated_at = new Date().toISOString();

  if (suspendReportedUser && report.reported_user_id) {
    if (!store.suspendedUserIds.includes(report.reported_user_id)) {
      store.suspendedUserIds.push(report.reported_user_id);
    }
  }

  logAudit(
    adminSession,
    suspendReportedUser ? 'report_resolved_user_suspended' : 'report_moderated',
    'report',
    report.id,
    `${status.toUpperCase()} (${report.reason}): ${resolutionNote}`
  );

  return { ok: true as const, report };
}
