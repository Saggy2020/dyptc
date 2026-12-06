import { beforeEach, describe, expect, it } from 'vitest';
import {
  addPortfolioProjectForSession,
  canViewWorkerPhone,
  getOrCreateWorkerForSession,
  getWorkerDetails,
  searchWorkers,
  updateWorkerForSession,
} from '@/lib/services/workers-service';
import { filterAndSortWorkers } from '@/features/discovery/discover-helpers';
import {
  applyToJob,
  createDirectHireRequest,
  createJobPost,
  listJobs,
  postChatMessage,
  transitionApplicationStatus,
  transitionDirectRequestStatus,
} from '@/lib/services/jobs-service';
import {
  confirmJobCompletion,
  replyToReview,
  resolveModerationReport,
  submitAbuseReport,
  submitVerificationRequest,
  submitVerifiedReview,
} from '@/lib/services/trust-service';
import {
  CreateJobSchema,
  CreateReviewSchema,
  ProfileUpdateSchema,
  SendOtpSchema,
  SubmitVerSchema,
  VerifyOtpSchema,
  WorkerSearchQuerySchema,
} from '@/schemas/domain-schemas';
import type { SessionUser } from '@/types/domain';

const workerSession: SessionUser = {
  id: 'usr-w-1',
  role: 'worker',
  fullName: 'Ramesh Kamble',
  workerId: 'KS-MH-26-A7K2P9',
  city: 'Pune',
  preferredLanguage: 'en',
  isDemo: true,
  dpdpConsented: true,
};

const customerSession: SessionUser = {
  id: 'usr-c-1',
  role: 'customer',
  fullName: 'Ananya Deshmukh',
  city: 'Pune',
  preferredLanguage: 'en',
  isDemo: true,
  dpdpConsented: true,
};

const adminSession: SessionUser = {
  id: 'usr-admin-1',
  role: 'admin',
  fullName: 'Kartik Deshpande (Verifier)',
  city: 'Pune',
  preferredLanguage: 'en',
  isDemo: true,
  dpdpConsented: true,
};

describe('KAAM-SETU Business Services & Zod Schemas', () => {
  beforeEach(() => {
    delete globalThis.__kaamsetuDemoStore;
  });

  it('searches, filters, sorts, and inspects worker profiles accurately', () => {
    const elecPune = searchWorkers({
      occupation: 'electrician',
      city: 'Pune',
      verification: 'level_2',
      hasPortfolio: true,
      hasOwnTools: true,
      sort: 'highest_rated',
    });
    expect(elecPune.length).toBeGreaterThan(0);
    expect(elecPune.every((w) => w.occupation_slug === 'electrician')).toBe(true);

    const hindiMatch = searchWorkers({ q: 'इलेक्ट्रीशियन' });
    expect(hindiMatch.some((w) => w.occupation_slug === 'electrician')).toBe(true);

    const nearPune = searchWorkers({
      lat: 18.5074,
      lng: 73.8077,
      radiusKm: 10,
      sort: 'nearest',
    });
    expect(nearPune.length).toBeGreaterThan(0);
    expect(nearPune[0]!.distanceKm).not.toBeNull();

    expect(searchWorkers({ sort: 'most_experienced' })[0]!.years_experience).toBeGreaterThanOrEqual(
      10
    );
    expect(searchWorkers({ sort: 'recently_active' }).length).toBeGreaterThan(10);

    const details = getWorkerDetails('ks-mh-26-a7k2p9');
    expect(details?.liveStatus).toBe('valid');
    expect(getWorkerDetails('KS-XX-99-NONE00')).toBeNull();
  });

  it('creates, updates worker profiles and detects duplicate/missing-EXIF media', () => {
    const tempSession: SessionUser = {
      id: 'usr-temp-1',
      role: 'worker',
      fullName: 'तुषार शिंदे',
      workerId: 'KS-MH-26-TST999',
      preferredLanguage: 'mr',
      isDemo: true,
      dpdpConsented: true,
    };

    const created = getOrCreateWorkerForSession(tempSession);
    expect(created.worker_id).toBe('KS-MH-26-TST999');

    const updated = updateWorkerForSession(tempSession, {
      full_name: 'तुषार शिंदे',
      occupation_slug: 'plumber',
      skills: ['CPVC', 'Bathroom Fitting', 'Solar'],
      specialisations: ['Leak Check'],
      years_experience: 7,
      languages_spoken: ['mr', 'hi'],
      city: 'Pune',
      area: 'Karve Nagar',
      pincode: '411052',
      service_radius_km: 20,
      availability: 'available_now',
      preferred_work_types: ['daily_wage'],
      expected_wage_min: 800,
      expected_wage_max: 1000,
      wage_unit: 'per_day',
      tools_owned: ['Hydro Pump'],
      has_own_transport: true,
      show_phone_public: false,
      show_exact_location: false,
      bio: 'Verified Pune plumber with 7 years residential fitting experience.',
    });
    expect(updated.profile_completeness).toBeGreaterThanOrEqual(75);

    const proj1 = addPortfolioProjectForSession(tempSession, {
      title: 'Bathroom Piping Upgrade',
      category: 'Plumbing & Sanitation',
      description: 'Replaced old GI line with insulated CPVC.',
      project_date: '2026-12-01',
      location_area: 'Karve Nagar, Pune',
      duration_label: '2 days',
      materials_tools_used: ['CPVC'],
      media: [
        {
          media_kind: 'image',
          url: 'data:image/jpeg;base64,/9j/4AAQ',
          is_before_image: false,
          is_after_image: true,
          caption: 'Finished lines',
          file_hash_sha256: 'hash-abc-123',
          has_exif: false,
        },
      ],
    });
    expect(proj1.duplicateFlagged).toBe(false);
    expect(proj1.exifWarning).toBe(true);

    const proj2 = addPortfolioProjectForSession(tempSession, {
      title: 'Duplicate Attempt',
      category: 'Plumbing & Sanitation',
      description: 'Testing duplicate hash flag enforcement.',
      project_date: '2026-12-02',
      location_area: 'Pune',
      duration_label: '1 day',
      materials_tools_used: ['CPVC'],
      media: [
        {
          media_kind: 'image',
          url: 'data:image/jpeg;base64,/9j/4AAQ',
          is_before_image: false,
          is_after_image: true,
          caption: 'Dup',
          file_hash_sha256: 'hash-abc-123',
          has_exif: true,
        },
      ],
    });
    expect(proj2.duplicateFlagged).toBe(true);
  });

  it('handles full job lifecycle, pipeline authz, direct requests, and chat', () => {
    const newJob = createJobPost(customerSession, {
      title: 'Replace Bathroom Fan & Geyser MCB',
      occupation_slug: 'electrician',
      required_skills: ['MCB & DB Panel'],
      description: 'Need licensed electrician to wire dedicated 16A geyser MCB safely.',
      workers_needed: 1,
      city: 'Pune',
      area: 'Kothrud',
      pincode: '411038',
      budget_type: 'per_day',
      budget_min_inr: 600, // below electrician min 700
      budget_max_inr: 750,
      duration_label: '1 day',
      start_date: '2026-12-10',
      urgency: 'urgent',
      preferred_language: 'mr',
    });
    expect(newJob.below_benchmark_flag).toBe(true);

    const workerJobs = listJobs({ city: 'Pune' }, searchWorkers({})[0]);
    expect(workerJobs.length).toBeGreaterThan(0);

    const applied = applyToJob(workerSession, {
      jobId: newJob.id,
      note: 'Available tomorrow morning',
      proposedRateInr: 750,
    });
    expect(applied.ok).toBe(true);
    if (!applied.ok) return;

    // Duplicate application rejected
    const dupApply = applyToJob(workerSession, { jobId: newJob.id });
    expect(dupApply.ok).toBe(false);

    // Worker cannot shortlist themselves
    const badStage = transitionApplicationStatus(workerSession, applied.application.id, 'hired');
    expect(badStage.ok).toBe(false);

    // Poster shortlists and hires
    const hired = transitionApplicationStatus(customerSession, applied.application.id, 'hired');
    expect(hired.ok).toBe(true);
    if (hired.ok) expect(hired.application.status).toBe('hired');

    // Direct request + chat enforcement
    const dr = createDirectHireRequest(customerSession, {
      workerProfileId: 'wp-1',
      title: 'Inverter Check',
      description: 'Quick 1-hour battery terminal inspection.',
      city: 'Pune',
      area: 'Kothrud',
      proposedBudgetInr: 500,
    });
    expect(dr.ok).toBe(true);
    if (!dr.ok) return;

    const accepted = transitionDirectRequestStatus(workerSession, dr.request.id, 'accepted');
    expect(accepted.ok).toBe(true);

    const msgOk = postChatMessage(customerSession, {
      directRequestId: dr.request.id,
      body: 'Please come by 10 AM',
    });
    expect(msgOk.ok).toBe(true);

    const outsiderMsg = postChatMessage(
      { ...customerSession, id: 'usr-outsider' },
      { directRequestId: dr.request.id, body: 'Intruder' }
    );
    expect(outsiderMsg.ok).toBe(false);

    // Application thread message & non-participant checks
    const appMsg = postChatMessage(workerSession, {
      applicationId: applied.application.id,
      body: 'Sharing panel photo',
      attachmentType: 'image',
      attachmentUrl: 'data:image/png;base64,AAAA',
    });
    expect(appMsg.ok).toBe(true);
    expect(
      postChatMessage(
        { ...workerSession, id: 'usr-intruder' },
        { applicationId: applied.application.id, body: 'nope' }
      ).ok
    ).toBe(false);
    expect(postChatMessage(customerSession, { body: 'missing thread' }).ok).toBe(false);

    // List jobs with GPS radius and urgency filter + closed job apply rejection
    const nearJobs = listJobs({ lat: 18.5074, lng: 73.8077, radiusKm: 15, urgency: 'urgent' });
    expect(nearJobs.length).toBeGreaterThan(0);

    transitionApplicationStatus(customerSession, applied.application.id, 'completed');
    expect(applyToJob(workerSession, { jobId: newJob.id }).ok).toBe(false);

    // Search filters coverage: availability, minExp, maxWage, minRating, language, pincode
    const filteredWorkers = searchWorkers({
      pincode: '411',
      minExp: 5,
      maxWage: 1200,
      minRating: 4.5,
      availability: 'available_now',
      language: 'mr',
      hasOwnTransport: true,
    });
    expect(filteredWorkers.length).toBeGreaterThan(0);
  });

  it('enforces dual-confirmed completion, one review per job, 1-time reply, and Aadhaar privacy', () => {
    // Reject full 12-digit Aadhaar
    const fullAadhaar = submitVerificationRequest(workerSession, {
      target_level: 'level_2',
      doc_type: 'aadhaar_last4',
      identifier_input: '123456789012',
      submitted_notes: 'My aadhaar card',
    });
    expect(fullAadhaar.ok).toBe(false);

    // Valid masked last-4 accepted
    const validVer = submitVerificationRequest(workerSession, {
      target_level: 'level_2',
      doc_type: 'aadhaar_last4',
      identifier_input: '7391',
      submitted_notes: 'Last 4 digits verified with card',
    });
    expect(validVer.ok).toBe(true);

    // Unconfirmed app-1 cannot be reviewed yet
    const preConfirmReview = submitVerifiedReview(customerSession, {
      applicationId: 'app-1',
      quality: 5,
      punctuality: 5,
      behaviour: 5,
      safety: 5,
      value_for_money: 5,
      comment: 'Premature review before work confirmed by both sides.',
    });
    expect(preConfirmReview.ok).toBe(false);

    // Worker confirms first (single side)
    const wConf = confirmJobCompletion(workerSession, { applicationId: 'app-1' });
    expect(wConf.ok && !wConf.dualConfirmed).toBe(true);

    // Customer confirms second (dual confirmed -> unlocks review)
    const cConf = confirmJobCompletion(customerSession, { applicationId: 'app-1' });
    expect(cConf.ok && cConf.dualConfirmed).toBe(true);

    // Verified review succeeds once
    const revOk = submitVerifiedReview(customerSession, {
      applicationId: 'app-1',
      quality: 5,
      punctuality: 5,
      behaviour: 5,
      safety: 5,
      value_for_money: 5,
      comment: 'Clean MCB replacement and thorough RCCB trip testing.',
    });
    expect(revOk.ok).toBe(true);
    if (!revOk.ok) return;

    // Duplicate review for same job rejected
    const dupRev = submitVerifiedReview(customerSession, {
      applicationId: 'app-1',
      quality: 5,
      punctuality: 5,
      behaviour: 5,
      safety: 5,
      value_for_money: 5,
      comment: 'Second duplicate review attempt should fail cleanly.',
    });
    expect(dupRev.ok).toBe(false);

    // Worker replies once, second reply blocked
    const reply1 = replyToReview(workerSession, revOk.review.id, 'Thank you madam!');
    expect(reply1.ok).toBe(true);
    const reply2 = replyToReview(workerSession, revOk.review.id, 'Second reply');
    expect(reply2.ok).toBe(false);

    // Moderation report & suspension hides worker from search and QR marks suspended
    const rep = submitAbuseReport(customerSession, {
      reportedUserId: 'usr-w-2',
      reportedWorkerIdCode: 'KS-MH-26-B4M8R2',
      targetLabel: 'Suresh Yadav',
      reason: 'misconduct',
      details: 'Verification check test case details.',
    });
    const resolved = resolveModerationReport(adminSession, rep.id, 'resolved', 'Suspended test', true);
    expect(resolved.ok).toBe(true);
    expect(getWorkerDetails('KS-MH-26-B4M8R2')?.liveStatus).toBe('suspended');

    // Direct request completion & review + validation error branches
    const dr2 = createDirectHireRequest(customerSession, {
      workerProfileId: 'wp-1',
      title: 'Ceiling Fan Wiring',
      description: 'Replace two ceiling fan capacitors cleanly.',
      city: 'Pune',
      area: 'Kothrud',
    });
    if (dr2.ok) {
      expect(submitVerifiedReview(customerSession, {
        directRequestId: dr2.request.id,
        quality: 5,
        punctuality: 5,
        behaviour: 5,
        safety: 5,
        value_for_money: 5,
        comment: 'Cannot review before dual confirmation.',
      }).ok).toBe(false);

      expect(confirmJobCompletion({ ...customerSession, id: 'outsider' }, { directRequestId: dr2.request.id }).ok).toBe(false);
      confirmJobCompletion(workerSession, { directRequestId: dr2.request.id });
      const dualDr = confirmJobCompletion(customerSession, { directRequestId: dr2.request.id });
      expect(dualDr.ok && dualDr.dualConfirmed).toBe(true);

      const drRev = submitVerifiedReview(customerSession, {
        directRequestId: dr2.request.id,
        quality: 5,
        punctuality: 4,
        behaviour: 5,
        safety: 5,
        value_for_money: 5,
        comment: 'Fast direct hire completion and fair pricing.',
      });
      expect(drRev.ok).toBe(true);
      expect(
        submitVerifiedReview(customerSession, {
          directRequestId: dr2.request.id,
          quality: 5,
          punctuality: 5,
          behaviour: 5,
          safety: 5,
          value_for_money: 5,
          comment: 'Duplicate direct request review blocked.',
        }).ok
      ).toBe(false);
    }

    expect(confirmJobCompletion(customerSession, {}).ok).toBe(false);
    expect(submitVerifiedReview(customerSession, {
      quality: 5,
      punctuality: 5,
      behaviour: 5,
      safety: 5,
      value_for_money: 5,
      comment: 'Missing both IDs rejected cleanly.',
    }).ok).toBe(false);
    expect(replyToReview(customerSession, revOk.review.id, 'Not the worker').ok).toBe(false);
  });

  it('enforces strict Zod schema boundary values and rejects malformed/unknown fields', () => {
    expect(
      SendOtpSchema.safeParse({ channel: 'phone', phone: '12345', dpdpConsent: true }).success
    ).toBe(false);
    expect(
      SendOtpSchema.safeParse({ channel: 'phone', phone: '9823011223', dpdpConsent: false }).success
    ).toBe(false);
    expect(
      SendOtpSchema.safeParse({
        channel: 'phone',
        phone: '9823011223',
        dpdpConsent: true,
        extraHackField: 'injected',
      }).success
    ).toBe(false);

    expect(
      VerifyOtpSchema.safeParse({
        channel: 'email',
        email: 'worker@kaamsetu.in',
        otp: '123456',
        role: 'worker',
        fullName: 'अजय कुलकर्णी',
        city: 'Pune',
      }).success
    ).toBe(true);

    expect(
      CreateReviewSchema.safeParse({
        applicationId: 'app-1',
        quality: 6, // out of range (1..5)
        punctuality: 5,
        behaviour: 5,
        safety: 5,
        value_for_money: 5,
        comment: 'Valid length review text here.',
      }).success
    ).toBe(false);

    expect(
      ProfileUpdateSchema.safeParse({
        full_name: 'A', // too short
        occupation_slug: 'electrician',
        skills: [],
        specialisations: [],
        years_experience: -1,
        languages_spoken: [],
        city: 'Pune',
        area: 'Kothrud',
        pincode: '4110', // invalid pincode
        service_radius_km: 15,
        availability: 'available_now',
        preferred_work_types: ['daily_wage'],
        expected_wage_min: 700,
        expected_wage_max: 900,
        wage_unit: 'per_day',
        tools_owned: [],
        has_own_transport: false,
        show_phone_public: false,
        show_exact_location: false,
        bio: '',
      }).success
    ).toBe(false);

    expect(
      CreateJobSchema.safeParse({
        title: 'Plumber required for sink leak',
        occupation_slug: 'plumber',
        required_skills: ['CPVC'],
        description: 'Urgent sink trap replacement and tap sealing in Kothrud flat.',
        workers_needed: 1,
        city: 'Pune',
        area: 'Kothrud',
        pincode: '411038',
        budget_type: 'per_day',
        budget_min_inr: 700,
        budget_max_inr: 900,
        duration_label: '1 day',
        start_date: '2026-12-08',
        urgency: 'today',
      }).success
    ).toBe(true);

    expect(
      SubmitVerSchema.safeParse({
        target_level: 'level_2',
        doc_type: 'aadhaar_last4',
        identifier_input: '4829',
        submitted_notes: 'Short',
      }).success
    ).toBe(true);

    expect(
      WorkerSearchQuerySchema.safeParse({ minExp: '3', maxWage: '1200', sort: 'nearest' }).success
    ).toBe(true);
    expect(
      WorkerSearchQuerySchema.safeParse({ minExp: 'not-a-number' }).success
    ).toBe(false);

    // Additional schema branches (missing phone vs email, directRequestId review)
    expect(SendOtpSchema.safeParse({ channel: 'email', dpdpConsent: true }).success).toBe(false);
    expect(SendOtpSchema.safeParse({ channel: 'phone', dpdpConsent: true }).success).toBe(false);
    expect(
      VerifyOtpSchema.safeParse({
        channel: 'email',
        otp: '123456',
        role: 'customer',
        fullName: 'Test User',
      }).success
    ).toBe(false);
    expect(
      CreateReviewSchema.safeParse({
        directRequestId: 'dr-1',
        quality: 4,
        punctuality: 4,
        behaviour: 5,
        safety: 5,
        value_for_money: 4,
        comment: 'Direct request completed neatly on time.',
      }).success
    ).toBe(true);
    expect(
      CreateReviewSchema.safeParse({
        quality: 4,
        punctuality: 4,
        behaviour: 5,
        safety: 5,
        value_for_money: 4,
        comment: 'Missing application and directRequest ID.',
      }).success
    ).toBe(false);

    // Service error paths (job filtering, worker search sort/filter edges, direct request transitions, chat)
    expect(searchWorkers({ sort: 'nearest' }).length).toBeGreaterThan(0);
    expect(
      searchWorkers({
        language: 'mr',
        minRating: 4,
        maxWage: 1500,
        minExp: 2,
        availability: 'available_now',
        pincode: '411',
      }).length
    ).toBeGreaterThan(0);

    const filteredJobs = listJobs({
      occupation: 'electrician',
      city: 'Pune',
      urgency: 'normal',
      status: 'open',
      q: 'Pune',
    });
    expect(Array.isArray(filteredJobs)).toBe(true);
    expect(postChatMessage(customerSession, { applicationId: 'app-missing', body: 'Hi' }).ok).toBe(false);
    expect(postChatMessage(customerSession, { directRequestId: 'dr-missing', body: 'Hi' }).ok).toBe(false);
    expect(postChatMessage(customerSession, { body: 'Missing thread ID' }).ok).toBe(false);

    // Valid chat thread and transition across a direct hire enquiry
    const drChatTarget = createDirectHireRequest(customerSession, {
      workerProfileId: 'wp-1',
      title: 'Switchboard Replacement',
      description: 'Replace hall 8-module modular plate safely.',
      city: 'Pune',
      area: 'Kothrud',
    });
    if (drChatTarget.ok) {
      expect(
        postChatMessage(customerSession, { directRequestId: drChatTarget.request.id, body: 'Morning 9am ok?' }).ok
      ).toBe(true);
      expect(
        postChatMessage(workerSession, { directRequestId: drChatTarget.request.id, body: 'Yes, confirmed!' }).ok
      ).toBe(true);
      expect(
        postChatMessage({ ...customerSession, id: 'outsider' }, { directRequestId: drChatTarget.request.id, body: 'Leak' }).ok
      ).toBe(false);
      expect(
        transitionDirectRequestStatus(workerSession, drChatTarget.request.id, 'accepted').ok
      ).toBe(true);
      expect(
        transitionDirectRequestStatus({ ...customerSession, id: 'outsider' }, drChatTarget.request.id, 'declined').ok
      ).toBe(false);
    }

    expect(transitionApplicationStatus(customerSession, 'app-missing', 'shortlisted').ok).toBe(false);
    expect(transitionDirectRequestStatus(customerSession, 'dr-missing', 'accepted').ok).toBe(false);
    expect(resolveModerationReport(adminSession, 'rep-missing', 'dismissed', 'Not found').ok).toBe(false);
  });

  it('enforces DPDP phone consent gating and client discovery helper filters cleanly', () => {
    const publicDetails = getWorkerDetails('KS-MH-26-A7K2P9')!;
    const privateWorker = { ...publicDetails.worker, show_phone_public: false };
    const optedInWorker = { ...publicDetails.worker, show_phone_public: true };

    // Anonymous always masked
    expect(canViewWorkerPhone(optedInWorker, null)).toBe(false);
    // Admin & owner always allowed
    expect(canViewWorkerPhone(privateWorker, adminSession)).toBe(true);
    expect(canViewWorkerPhone(privateWorker, workerSession)).toBe(true);
    // Signed-in customer allowed when worker opted in
    expect(canViewWorkerPhone(optedInWorker, customerSession)).toBe(true);
    // Unrelated customer blocked when show_phone_public is false unless hired/accepted
    const stranger: SessionUser = { ...customerSession, id: 'usr-stranger-999' };
    expect(canViewWorkerPhone(privateWorker, stranger)).toBe(false);

    // Direct hire request acceptance grants phone access cleanly to the hiring customer
    const dr = createDirectHireRequest(stranger, {
      workerProfileId: privateWorker.id,
      title: 'Panel inspection',
      description: 'Check main breaker in Pune flat.',
      city: 'Pune',
      area: 'Kothrud',
    });
    expect(dr.ok).toBe(true);
    if (dr.ok) {
      transitionDirectRequestStatus(workerSession, dr.request.id, 'accepted');
      expect(canViewWorkerPhone(privateWorker, stranger)).toBe(true);
    }

    // Exercise remaining discover-helpers nearest/best_match branches
    const pool = searchWorkers({}).slice(0, 6);
    const near = filterAndSortWorkers(pool, {
      query: '',
      occupation: 'all',
      city: 'all',
      pincode: '',
      minExp: 0,
      maxWage: 2000,
      minRating: 0,
      availability: 'all',
      verification: 'all',
      language: 'all',
      radiusKm: 50,
      hasPortfolio: false,
      hasOwnTools: false,
      hasOwnTransport: false,
      savedOnly: false,
      savedIds: [],
      userLocation: null,
      sortBy: 'nearest',
    });
    expect(near.length).toBe(6);

    const haversineFiltered = filterAndSortWorkers(pool, {
      query: 'Pune',
      occupation: 'all',
      city: 'all',
      pincode: '',
      minExp: 0,
      maxWage: 2000,
      minRating: 0,
      availability: 'all',
      verification: 'all',
      language: 'all',
      radiusKm: 5000,
      hasPortfolio: false,
      hasOwnTools: false,
      hasOwnTransport: false,
      savedOnly: true,
      savedIds: pool.map((w) => w.id),
      userLocation: { lat: 18.5204, lng: 73.8567 },
      sortBy: 'best_match',
    });
    expect(Array.isArray(haversineFiltered)).toBe(true);
  });
});
