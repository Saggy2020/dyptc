import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as healthGet } from '@/app/api/health/route';
import { POST as otpSendPost } from '@/app/api/auth/otp/send/route';
import { POST as otpVerifyPost } from '@/app/api/auth/otp/verify/route';
import { POST as demoSwitchPost } from '@/app/api/auth/demo-switch/route';
import { POST as logoutPost } from '@/app/api/auth/logout/route';
import { GET as workersGet } from '@/app/api/workers/route';
import { GET as workerGet } from '@/app/api/workers/[workerId]/route';
import { GET as verifyStatusGet } from '@/app/api/workers/[workerId]/verify-status/route';
import { GET as profileGet, PUT as profilePut } from '@/app/api/workers/profile/route';
import { GET as jobsGet, POST as jobsPost } from '@/app/api/jobs/route';
import { GET as jobGet, PATCH as jobPatch } from '@/app/api/jobs/[jobId]/route';
import { GET as appsGet, POST as appsPost } from '@/app/api/applications/route';
import { PATCH as appPatch } from '@/app/api/applications/[appId]/route';
import { POST as confirmPost } from '@/app/api/completions/confirm/route';
import { GET as reviewsGet, POST as reviewsPost } from '@/app/api/reviews/route';
import { POST as reviewReplyPost } from '@/app/api/reviews/[reviewId]/reply/route';
import { GET as verifsGet, POST as verifsPost } from '@/app/api/verifications/route';
import { GET as reportsGet, POST as reportsPost } from '@/app/api/reports/route';
import { GET as adminQueueGet } from '@/app/api/admin/queue/route';
import { PATCH as adminVerPatch } from '@/app/api/admin/verifications/[id]/route';
import { PATCH as adminPortfolioPatch } from '@/app/api/admin/portfolio/[projectId]/route';
import { PATCH as adminReportPatch } from '@/app/api/admin/reports/[id]/route';
import { POST as aiNlSearchPost } from '@/app/api/ai/nl-search/route';
import { POST as aiVoicePost } from '@/app/api/ai/voice-onboard/route';
import { POST as aiJobAssistPost } from '@/app/api/ai/job-assist/route';
import { POST as aiTeamPost } from '@/app/api/ai/team-builder/route';
import { POST as aiPortfolioPost } from '@/app/api/ai/portfolio-assist/route';

const cookieJar = new Map<string, string>();
const reqHeaderMap = new Map<string, string>([
  ['host', 'localhost:3000'],
  ['x-forwarded-for', '10.10.0.1'],
]);

let mockSupabaseClient: Record<string, unknown> | null = null;

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: async () => mockSupabaseClient,
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      const val = cookieJar.get(name);
      return val === undefined ? undefined : { name, value: val };
    },
    getAll: () => Array.from(cookieJar.entries()).map(([name, value]) => ({ name, value })),
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
    delete: (name: string) => {
      cookieJar.delete(name);
    },
  }),
  headers: async () => ({
    get: (key: string) => reqHeaderMap.get(key.toLowerCase()) ?? null,
  }),
}));

function makeJsonReq(url: string, method: string, body?: unknown, ip = '10.10.0.1'): NextRequest {
  return new NextRequest(url, {
    method,
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': ip,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe('KAAM-SETU API Routes Integration Tests', () => {
  beforeEach(() => {
    cookieJar.clear();
    mockSupabaseClient = null;
    delete globalThis.__kaamsetuDemoStore;
    delete globalThis.__kaamsetuRateLimits;
    delete process.env.GEMINI_API_KEY;
    vi.restoreAllMocks();
  });

  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
  });

  it('serves /api/health telemetry', async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('ok');
    expect(json.seededMetrics.workers).toBeGreaterThanOrEqual(55);
  });

  it('validates OTP send, verify, demo-switch, and logout auth flows', async () => {
    const badConsent = await otpSendPost(
      makeJsonReq('http://localhost/api/auth/otp/send', 'POST', {
        channel: 'phone',
        phone: '9823011223',
        dpdpConsent: false,
      })
    );
    expect(badConsent.status).toBe(400);

    const okSend = await otpSendPost(
      makeJsonReq('http://localhost/api/auth/otp/send', 'POST', {
        channel: 'phone',
        phone: '9823011223',
        dpdpConsent: true,
      })
    );
    expect(okSend.status).toBe(200);
    expect((await okSend.json()).demoOtpHint).toBe('123456');

    const badOtp = await otpVerifyPost(
      makeJsonReq('http://localhost/api/auth/otp/verify', 'POST', {
        channel: 'phone',
        phone: '9823011223',
        otp: '000000',
        role: 'worker',
        fullName: 'Ramesh Kamble',
        city: 'Pune',
      })
    );
    expect(badOtp.status).toBe(401);

    const invalidPayloadVerify = await otpVerifyPost(
      makeJsonReq('http://localhost/api/auth/otp/verify', 'POST', { otp: '12' })
    );
    expect(invalidPayloadVerify.status).toBe(400);

    const okEmailSend = await otpSendPost(
      makeJsonReq('http://localhost/api/auth/otp/send', 'POST', {
        channel: 'email',
        email: 'prashant@demo.kaamsetu.in',
        dpdpConsent: true,
      })
    );
    expect(okEmailSend.status).toBe(200);

    const okVerify = await otpVerifyPost(
      makeJsonReq('http://localhost/api/auth/otp/verify', 'POST', {
        channel: 'phone',
        phone: '9823099112',
        otp: '123456',
        role: 'worker',
        fullName: 'Prashant Sawant',
        city: 'Pune',
      })
    );
    expect(okVerify.status).toBe(200);
    expect(cookieJar.has('kaamsetu_session')).toBe(true);

    await logoutPost();
    expect(cookieJar.has('kaamsetu_session')).toBe(false);

    const badDemo = await demoSwitchPost(
      makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'invalid' })
    );
    expect(badDemo.status).toBe(400);

    const okDemo = await demoSwitchPost(
      makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'worker' })
    );
    expect(okDemo.status).toBe(200);

    // Malformed JSON triggers clean 400 Invalid JSON handlers across auth routes
    const badJsonSend = new NextRequest('http://localhost/api/auth/otp/send', {
      method: 'POST',
      body: 'not-json',
    });
    expect((await otpSendPost(badJsonSend)).status).toBe(400);
    expect(
      (await otpVerifyPost(new NextRequest('http://localhost/api/auth/otp/verify', { method: 'POST', body: '{bad' }))).status
    ).toBe(400);
    expect(
      (await demoSwitchPost(new NextRequest('http://localhost/api/auth/demo-switch', { method: 'POST', body: '{bad' }))).status
    ).toBe(400);

    // Supabase mode branches (NEXT_PUBLIC_DEMO_MODE='false' + Supabase env configured)
    const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const origKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const origDemo = process.env.NEXT_PUBLIC_DEMO_MODE;
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://mock.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'mock-anon-key';
    process.env.NEXT_PUBLIC_DEMO_MODE = 'false';

    const updateUserMock = vi.fn().mockResolvedValue({ error: null });
    const signOutMock = vi.fn().mockResolvedValue({ error: null });
    mockSupabaseClient = {
      auth: {
        signInWithOtp: vi
          .fn()
          .mockResolvedValueOnce({ error: null })
          .mockResolvedValueOnce({ error: { message: 'SMS provider error' } })
          .mockResolvedValueOnce({ error: null }),
        verifyOtp: vi
          .fn()
          .mockResolvedValueOnce({ data: { user: null }, error: { message: 'Token expired' } })
          .mockResolvedValueOnce({ data: { user: { id: 'sb-u-1' } }, error: null })
          .mockResolvedValueOnce({ data: { user: { id: 'sb-u-2' } }, error: null }),
        updateUser: updateUserMock,
        signOut: signOutMock,
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: 'sb-usr-99',
              phone: '+919823011223',
              email: 'worker@kaamsetu.in',
              user_metadata: {
                role: 'worker',
                full_name: 'Supabase Worker',
                worker_id: 'KS-MH-26-SB0001',
              },
            },
          },
        }),
      },
    };

    const sbPhoneSend = await otpSendPost(
      makeJsonReq('http://localhost/api/auth/otp/send', 'POST', {
        channel: 'phone',
        phone: '9823011223',
        dpdpConsent: true,
      })
    );
    expect(sbPhoneSend.status).toBe(200);
    expect((await sbPhoneSend.json()).mode).toBe('supabase');

    const sbFailSend = await otpSendPost(
      makeJsonReq('http://localhost/api/auth/otp/send', 'POST', {
        channel: 'email',
        email: 'worker@kaamsetu.in',
        dpdpConsent: true,
      })
    );
    expect(sbFailSend.status).toBe(400);

    const sbVerifyErr = await otpVerifyPost(
      makeJsonReq('http://localhost/api/auth/otp/verify', 'POST', {
        channel: 'phone',
        phone: '9823011223',
        otp: '654321',
        role: 'worker',
        fullName: 'SB User',
        city: 'Jaipur',
      })
    );
    expect(sbVerifyErr.status).toBe(401);

    const sbVerifyPhoneOk = await otpVerifyPost(
      makeJsonReq('http://localhost/api/auth/otp/verify', 'POST', {
        channel: 'phone',
        phone: '9823011223',
        otp: '654321',
        role: 'worker',
        fullName: 'SB User',
        city: 'Pune',
      })
    );
    expect(sbVerifyPhoneOk.status).toBe(200);
    expect((await sbVerifyPhoneOk.json()).mode).toBe('supabase');

    const sbVerifyEmailOk = await otpVerifyPost(
      makeJsonReq('http://localhost/api/auth/otp/verify', 'POST', {
        channel: 'email',
        email: 'worker@kaamsetu.in',
        otp: '654321',
        role: 'customer',
        fullName: 'SB Customer',
        city: 'Nagpur',
      })
    );
    expect(sbVerifyEmailOk.status).toBe(200);

    // Clear cookie so getCurrentSession() falls through to mocked Supabase auth.getUser()
    cookieJar.clear();
    const profFromSb = await profileGet();
    expect(profFromSb.status).toBe(200);

    await logoutPost();
    expect(signOutMock).toHaveBeenCalled();

    mockSupabaseClient = null;
    process.env.NEXT_PUBLIC_DEMO_MODE = origDemo;
    process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origKey;
  });

  it('enforces worker discovery filters, phone masking, verify-status, and profile RBAC', async () => {
    const listRes = await workersGet(
      new NextRequest('http://localhost/api/workers?occupation=electrician&city=Pune')
    );
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    expect(listJson.total).toBeGreaterThan(0);

    // Masked phone for unauthenticated viewer & 404 for missing worker
    const maskedRes = await workerGet(new NextRequest('http://localhost/api/workers/KS-MH-26-B4M8R2'), {
      params: Promise.resolve({ workerId: 'KS-MH-26-B4M8R2' }),
    });
    expect(maskedRes.status).toBe(200);
    const maskedData = await maskedRes.json();
    expect(maskedData.worker.phoneVisible).toBe(false);
    expect(maskedData.worker.phone).toContain('***');

    expect(
      (
        await workerGet(new NextRequest('http://localhost/api/workers/UNKNOWN'), {
          params: Promise.resolve({ workerId: 'UNKNOWN' }),
        })
      ).status
    ).toBe(404);

    // Search query params coverage
    const geoSearch = await workersGet(
      new NextRequest(
        'http://localhost/api/workers?q=electrician&minExp=2&maxWage=1500&minRating=4&hasPortfolio=true&hasOwnTools=true&hasOwnTransport=true&lat=18.52&lng=73.85&radiusKm=30&sort=nearest'
      )
    );
    expect(geoSearch.status).toBe(200);

    // Unauthenticated GET /api/workers/profile -> 401
    expect((await profileGet()).status).toBe(401);

    const missingVerify = await verifyStatusGet(
      new NextRequest('http://localhost/api/workers/UNKNOWN/verify-status'),
      { params: Promise.resolve({ workerId: 'UNKNOWN' }) }
    );
    expect(missingVerify.status).toBe(404);

    const okVerify = await verifyStatusGet(
      new NextRequest('http://localhost/api/workers/KS-MH-26-A7K2P9/verify-status'),
      { params: Promise.resolve({ workerId: 'KS-MH-26-A7K2P9' }) }
    );
    expect((await okVerify.json()).status).toBe('valid');

    // Unauthenticated PUT -> 401
    const unauthPut = await profilePut(makeJsonReq('http://localhost/api/workers/profile', 'PUT', {}));
    expect(unauthPut.status).toBe(401);

    // Switch to customer -> PUT -> 403
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'customer' }));
    const rolePut = await profilePut(makeJsonReq('http://localhost/api/workers/profile', 'PUT', {}));
    expect(rolePut.status).toBe(403);

    // Switch to worker -> GET & valid PUT -> 200
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'worker' }));
    const myProfile = await profileGet();
    expect(myProfile.status).toBe(200);

    const validPut = await profilePut(
      makeJsonReq('http://localhost/api/workers/profile', 'PUT', {
        full_name: 'Ramesh Kamble',
        occupation_slug: 'electrician',
        skills: ['MCB Panel', 'Wiring', 'Inverter'],
        specialisations: ['Earthing'],
        years_experience: 10,
        languages_spoken: ['mr', 'hi'],
        city: 'Pune',
        area: 'Kothrud',
        pincode: '411038',
        service_radius_km: 20,
        availability: 'available_now',
        preferred_work_types: ['daily_wage'],
        expected_wage_min: 900,
        expected_wage_max: 1150,
        wage_unit: 'per_day',
        tools_owned: ['Fluke Tester'],
        has_own_transport: true,
        show_phone_public: true,
        show_exact_location: false,
        bio: 'Updated licensed Pune electrician serving residential apartments.',
      })
    );
    expect(validPut.status).toBe(200);

    // Invalid PUT profile fields -> 400
    const badPut = await profilePut(
      makeJsonReq('http://localhost/api/workers/profile', 'PUT', {
        full_name: 'A',
        pincode: 'bad',
      })
    );
    expect(badPut.status).toBe(400);
  });

  it('enforces job creation, application pipeline permissions, completions, reviews, and rate limits', async () => {
    // Worker cannot post jobs; customer invalid job body -> 400
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'worker' }));
    const workerJobPost = await jobsPost(makeJsonReq('http://localhost/api/jobs', 'POST', {}));
    expect(workerJobPost.status).toBe(403);

    // Customer posts invalid then valid job
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'customer' }));
    expect((await jobsPost(makeJsonReq('http://localhost/api/jobs', 'POST', { title: 'x' }))).status).toBe(400);
    const jobCreate = await jobsPost(
      makeJsonReq('http://localhost/api/jobs', 'POST', {
        title: 'Install Inverter Changeover Box',
        occupation_slug: 'electrician',
        required_skills: ['Inverter Setup'],
        description: 'Need neat changeover wiring near main DB box in Kothrud.',
        workers_needed: 1,
        city: 'Pune',
        area: 'Kothrud',
        pincode: '411038',
        budget_type: 'per_day',
        budget_min_inr: 850,
        budget_max_inr: 1000,
        duration_label: '1 day',
        start_date: '2026-12-09',
        urgency: 'normal',
        preferred_language: 'mr',
      })
    );
    expect(jobCreate.status).toBe(201);
    const { job } = await jobCreate.json();

    expect((await jobsGet(new NextRequest('http://localhost/api/jobs?city=Pune'))).status).toBe(200);
    expect(
      (await jobGet(new NextRequest(`http://localhost/api/jobs/${job.id}`), { params: Promise.resolve({ jobId: job.id }) })).status
    ).toBe(200);

    // Customer cannot apply as worker
    const custApply = await appsPost(makeJsonReq('http://localhost/api/applications', 'POST', { jobId: job.id }));
    expect(custApply.status).toBe(403);

    // Worker applies
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'worker' }));
    const applyOk = await appsPost(
      makeJsonReq('http://localhost/api/applications', 'POST', { jobId: job.id, proposedRateInr: 900 })
    );
    expect(applyOk.status).toBe(201);
    const { application } = await applyOk.json();
    expect((await appsGet()).status).toBe(200);
    // Duplicate application & missing application transition checks
    expect(
      (await appsPost(makeJsonReq('http://localhost/api/applications', 'POST', { jobId: job.id }))).status
    ).toBe(400);
    expect(
      (await appsPost(makeJsonReq('http://localhost/api/applications', 'POST', {}))).status
    ).toBe(400);

    // Worker cannot mark self hired
    const forbiddenStage = await appPatch(
      makeJsonReq(`http://localhost/api/applications/${application.id}`, 'PATCH', { status: 'hired' }),
      { params: Promise.resolve({ appId: application.id }) }
    );
    expect(forbiddenStage.status).toBe(403);
    expect(
      (
        await appPatch(
          makeJsonReq('http://localhost/api/applications/app-1', 'PATCH', { status: 'invalid_stage' }),
          { params: Promise.resolve({ appId: 'app-1' }) }
        )
      ).status
    ).toBe(400);

    // Customer hires -> worker & customer confirm completion -> review submitted
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'customer' }));
    const hired = await appPatch(
      makeJsonReq(`http://localhost/api/applications/${application.id}`, 'PATCH', { status: 'hired' }),
      { params: Promise.resolve({ appId: application.id }) }
    );
    expect(hired.status).toBe(200);

    expect(
      (
        await jobPatch(
          makeJsonReq(`http://localhost/api/jobs/${job.id}`, 'PATCH', { status: 'in_progress' }),
          { params: Promise.resolve({ jobId: job.id }) }
        )
      ).status
    ).toBe(200);
    expect(
      (
        await jobPatch(
          makeJsonReq(`http://localhost/api/jobs/${job.id}`, 'PATCH', { status: 'bad_status' }),
          { params: Promise.resolve({ jobId: job.id }) }
        )
      ).status
    ).toBe(400);
    // Different customer cannot mutate someone else's job
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'contractor' }));
    expect(
      (
        await jobPatch(
          makeJsonReq(`http://localhost/api/jobs/${job.id}`, 'PATCH', { status: 'completed' }),
          { params: Promise.resolve({ jobId: job.id }) }
        )
      ).status
    ).toBe(403);

    // Worker confirms completion
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'worker' }));
    await confirmPost(
      makeJsonReq('http://localhost/api/completions/confirm', 'POST', { applicationId: application.id })
    );

    // Customer confirms & reviews
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'customer' }));
    const dualConf = await confirmPost(
      makeJsonReq('http://localhost/api/completions/confirm', 'POST', { applicationId: application.id })
    );
    expect((await dualConf.json()).dualConfirmed).toBe(true);

    const revOk = await reviewsPost(
      makeJsonReq('http://localhost/api/reviews', 'POST', {
        applicationId: application.id,
        quality: 5,
        punctuality: 5,
        behaviour: 5,
        safety: 5,
        value_for_money: 5,
        comment: 'Punctual arrival and safe earthing checks verified.',
      })
    );
    expect(revOk.status).toBe(201);
    const { review } = await revOk.json();
    expect((await reviewsGet(new NextRequest('http://localhost/api/reviews'))).status).toBe(200);

    // Customer views applications on their job & handles bad inputs
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'customer' }));
    expect((await appsGet()).status).toBe(200);
    expect((await reviewsGet(new NextRequest('http://localhost/api/reviews?workerProfileId=wp-1'))).status).toBe(200);
    expect((await reviewsPost(makeJsonReq('http://localhost/api/reviews', 'POST', { quality: 9 }))).status).toBe(400);

    // Worker replies once (400 short reply, 200 valid, 403 second reply)
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'worker' }));
    expect(
      (
        await reviewReplyPost(
          makeJsonReq(`http://localhost/api/reviews/${review.id}/reply`, 'POST', { reply: 'No' }),
          { params: Promise.resolve({ reviewId: review.id }) }
        )
      ).status
    ).toBe(400);
    const replyOk = await reviewReplyPost(
      makeJsonReq(`http://localhost/api/reviews/${review.id}/reply`, 'POST', {
        reply: 'Thank you for trusting KAAM-SETU!',
      }),
      { params: Promise.resolve({ reviewId: review.id }) }
    );
    expect(replyOk.status).toBe(200);
    expect(
      (
        await reviewReplyPost(
          makeJsonReq(`http://localhost/api/reviews/${review.id}/reply`, 'POST', {
            reply: 'Second reply rejected',
          }),
          { params: Promise.resolve({ reviewId: review.id }) }
        )
      ).status
    ).toBe(403);

    // Admin routes reject non-admin role (403)
    expect((await adminQueueGet()).status).toBe(403);
    expect(
      (
        await adminVerPatch(
          makeJsonReq('http://localhost/api/admin/verifications/ver-2', 'PATCH', {
            decision: 'approved',
            reason: 'Blocked',
          }),
          { params: Promise.resolve({ id: 'ver-2' }) }
        )
      ).status
    ).toBe(403);
    expect(
      (
        await adminPortfolioPatch(
          makeJsonReq('http://localhost/api/admin/portfolio/proj-2', 'PATCH', { state: 'admin_verified' }),
          { params: Promise.resolve({ projectId: 'proj-2' }) }
        )
      ).status
    ).toBe(403);
    expect(
      (
        await adminReportPatch(
          makeJsonReq('http://localhost/api/admin/reports/rep-1', 'PATCH', {
            status: 'resolved',
            resolutionNote: 'Blocked',
          }),
          { params: Promise.resolve({ id: 'rep-1' }) }
        )
      ).status
    ).toBe(403);

    // Rate limiting enforcement on abuse reports (>6 per minute -> 429)
    for (let i = 0; i < 6; i++) {
      await reportsPost(
        makeJsonReq('http://localhost/api/reports', 'POST', {
          targetLabel: 'Test site',
          reason: 'spam',
          details: 'Rate limit verification test entry details.',
        })
      );
    }
    const throttledReport = await reportsPost(
      makeJsonReq('http://localhost/api/reports', 'POST', {
        targetLabel: 'Test site',
        reason: 'spam',
        details: 'This 7th report inside 60s should trigger 429.',
      })
    );
    expect(throttledReport.status).toBe(429);
    expect((await reportsGet()).status).toBe(200);
  });

  it('enforces Aadhaar privacy, Admin RBAC, verification approvals, and moderation', async () => {
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'worker' }));

    // Non-admin blocked from admin queue
    expect((await adminQueueGet()).status).toBe(403);

    // Full Aadhaar rejected
    const badVer = await verifsPost(
      makeJsonReq('http://localhost/api/verifications', 'POST', {
        target_level: 'level_2',
        doc_type: 'aadhaar_last4',
        identifier_input: '123456789012',
        submitted_notes: 'Attempt full digits',
      })
    );
    expect(badVer.status).toBe(400);

    const okVer = await verifsPost(
      makeJsonReq('http://localhost/api/verifications', 'POST', {
        target_level: 'level_2',
        doc_type: 'aadhaar_last4',
        identifier_input: '9021',
        submitted_notes: 'Masked digits only',
      })
    );
    expect(okVer.status).toBe(201);
    expect((await verifsGet()).status).toBe(200);

    // Admin signs in and approves queue items
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'admin' }));
    const qRes = await adminQueueGet();
    expect(qRes.status).toBe(200);

    // Admin 400 & 404 edge paths
    expect(
      (
        await adminVerPatch(
          makeJsonReq('http://localhost/api/admin/verifications/ver-2', 'PATCH', { decision: 'invalid' }),
          { params: Promise.resolve({ id: 'ver-2' }) }
        )
      ).status
    ).toBe(400);
    expect(
      (
        await adminVerPatch(
          makeJsonReq('http://localhost/api/admin/verifications/ver-missing', 'PATCH', {
            decision: 'approved',
            reason: 'Missing check',
          }),
          { params: Promise.resolve({ id: 'ver-missing' }) }
        )
      ).status
    ).toBe(404);
    expect(
      (
        await adminPortfolioPatch(
          makeJsonReq('http://localhost/api/admin/portfolio/proj-missing', 'PATCH', {
            state: 'admin_verified',
          }),
          { params: Promise.resolve({ projectId: 'proj-missing' }) }
        )
      ).status
    ).toBe(404);
    expect(
      (
        await adminReportPatch(
          makeJsonReq('http://localhost/api/admin/reports/rep-missing', 'PATCH', {
            status: 'resolved',
            resolutionNote: 'Missing id check',
          }),
          { params: Promise.resolve({ id: 'rep-missing' }) }
        )
      ).status
    ).toBe(404);

    // Non-admin / unauthenticated guards across protected routes
    cookieJar.clear();
    expect((await reportsGet()).status).toBe(401);
    expect((await verifsGet()).status).toBe(401);
    expect((await appsGet()).status).toBe(401);
    expect((await appsPost(makeJsonReq('http://localhost/api/applications', 'POST', { jobId: 'job-1' }))).status).toBe(401);
    expect((await reviewsPost(makeJsonReq('http://localhost/api/reviews', 'POST', {}))).status).toBe(401);
    expect(
      (
        await reviewReplyPost(
          makeJsonReq('http://localhost/api/reviews/rev-1/reply', 'POST', { reply: 'Unauth' }),
          { params: Promise.resolve({ reviewId: 'rev-1' }) }
        )
      ).status
    ).toBe(401);
    expect((await reportsPost(makeJsonReq('http://localhost/api/reports', 'POST', {}))).status).toBe(401);
    expect((await verifsPost(makeJsonReq('http://localhost/api/verifications', 'POST', {}))).status).toBe(403);
    expect(
      (
        await jobPatch(
          makeJsonReq('http://localhost/api/jobs/job-1', 'PATCH', { status: 'completed' }),
          { params: Promise.resolve({ jobId: 'job-1' }) }
        )
      ).status
    ).toBe(401);
    expect(
      (
        await jobGet(new NextRequest('http://localhost/api/jobs/job-missing'), {
          params: Promise.resolve({ jobId: 'job-missing' }),
        })
      ).status
    ).toBe(404);

    // Re-sign in as Admin for happy-path approvals
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'admin' }));

    const approveVer = await adminVerPatch(
      makeJsonReq('http://localhost/api/admin/verifications/ver-2', 'PATCH', {
        decision: 'approved',
        reason: 'Matched masked Aadhaar proof cleanly.',
      }),
      { params: Promise.resolve({ id: 'ver-2' }) }
    );
    expect(approveVer.status).toBe(200);

    const approveProj = await adminPortfolioPatch(
      makeJsonReq('http://localhost/api/admin/portfolio/proj-2', 'PATCH', {
        state: 'admin_verified',
      }),
      { params: Promise.resolve({ projectId: 'proj-2' }) }
    );
    expect(approveProj.status).toBe(200);

    const resolveRep = await adminReportPatch(
      makeJsonReq('http://localhost/api/admin/reports/rep-1', 'PATCH', {
        status: 'resolved',
        resolutionNote: 'Wage settlement confirmed with contractor.',
        suspendReportedUser: false,
      }),
      { params: Promise.resolve({ id: 'rep-1' }) }
    );
    expect(resolveRep.status).toBe(200);
  });

  it('validates AI endpoints, handles Gemini API failure with fallback, and enforces AI rate limits', async () => {
    // 400 validation errors
    expect((await aiNlSearchPost(makeJsonReq('http://localhost/api/ai/nl-search', 'POST', { query: 'x' }))).status).toBe(400);
    expect((await aiVoicePost(makeJsonReq('http://localhost/api/ai/voice-onboard', 'POST', { transcript: 'hi' }))).status).toBe(400);
    expect((await aiJobAssistPost(makeJsonReq('http://localhost/api/ai/job-assist', 'POST', { plainDescription: 'ab' }))).status).toBe(400);
    expect((await aiTeamPost(makeJsonReq('http://localhost/api/ai/team-builder', 'POST', { projectDescription: 'ab' }))).status).toBe(400);
    expect((await aiPortfolioPost(makeJsonReq('http://localhost/api/ai/portfolio-assist', 'POST', { imageDataUrl: 'bad' }))).status).toBe(400);

    // Simulate configured Gemini API failing with HTTP 500 -> every endpoint degrades cleanly to deterministic fallback
    process.env.GEMINI_API_KEY = 'AIzaMockedKeyThatTriggersFetch123';
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('Upstream down', { status: 500 }));

    const nlRes = await aiNlSearchPost(
      makeJsonReq('http://localhost/api/ai/nl-search', 'POST', {
        query: 'mujhe kal Pune mein electrician chahiye',
      })
    );
    expect(nlRes.status).toBe(200);
    expect((await nlRes.json()).provider).toBe('fallback');

    const voiceRes = await aiVoicePost(
      makeJsonReq('http://localhost/api/ai/voice-onboard', 'POST', {
        transcript: 'Main Pune mein 8 saal se plumber hoon, 900 rupay roz',
        uiLang: 'hi',
      })
    );
    expect(voiceRes.status).toBe(200);
    expect((await voiceRes.json()).provider).toBe('fallback');

    const jobAst = await aiJobAssistPost(
      makeJsonReq('http://localhost/api/ai/job-assist', 'POST', {
        plainDescription: 'Urgent pipe leak repair in Kothrud Pune bathroom',
      })
    );
    expect(jobAst.status).toBe(200);
    expect((await jobAst.json()).provider).toBe('fallback');

    const teamRes = await aiTeamPost(
      makeJsonReq('http://localhost/api/ai/team-builder', 'POST', {
        projectDescription: '2-BHK flat renovation in Baner Pune',
      })
    );
    expect(teamRes.status).toBe(200);
    expect((await teamRes.json()).roles.length).toBeGreaterThanOrEqual(4);

    const portRes = await aiPortfolioPost(
      makeJsonReq('http://localhost/api/ai/portfolio-assist', 'POST', {
        imageDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
        tradeHint: 'electrician',
        targetLang: 'hi',
      })
    );
    expect(portRes.status).toBe(200);
    expect((await portRes.json()).provider).toBe('fallback');

    // Mock Gemini returning valid structured JSON -> returns provider: 'gemini'
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      occupation_slug: 'plumber',
                      city: 'Pune',
                      area: 'Baner',
                      max_wage: 950,
                      availability: 'available_now',
                      keywords: ['plumber', 'Pune'],
                      explanation: 'Plumber in Baner, Pune up to ₹950/day',
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      )
    );
    const geminiRes = await aiNlSearchPost(
      makeJsonReq(
        'http://localhost/api/ai/nl-search',
        'POST',
        { query: 'Baner Pune plumber under 950' },
        '10.10.0.99'
      )
    );
    expect(geminiRes.status).toBe(200);
    expect((await geminiRes.json()).provider).toBe('gemini');

    // Malformed JSON triggers safe 400 Bad Request across AI endpoints
    for (const [fn, url] of [
      [aiNlSearchPost, 'http://localhost/api/ai/nl-search'],
      [aiVoicePost, 'http://localhost/api/ai/voice-onboard'],
      [aiJobAssistPost, 'http://localhost/api/ai/job-assist'],
      [aiTeamPost, 'http://localhost/api/ai/team-builder'],
      [aiPortfolioPost, 'http://localhost/api/ai/portfolio-assist'],
    ] as const) {
      expect(
        (await fn(new NextRequest(url, { method: 'POST', body: '{bad-json', headers: { 'x-forwarded-for': '10.10.0.88' } }))).status
      ).toBe(400);
    }

    // Rate limit enforcement across AI endpoints (>30 search / >20 voice & portfolio)
    let hitSearch429 = false;
    for (let i = 0; i < 33; i++) {
      const rlRes = await aiNlSearchPost(
        makeJsonReq('http://localhost/api/ai/nl-search', 'POST', { query: 'plumber pune' }, '10.99.99.99')
      );
      if (rlRes.status === 429) {
        hitSearch429 = true;
        break;
      }
    }
    expect(hitSearch429).toBe(true);

    let hitVoice429 = false;
    let hitPortfolio429 = false;
    for (let i = 0; i < 25; i++) {
      const vr = await aiVoicePost(
        makeJsonReq('http://localhost/api/ai/voice-onboard', 'POST', { transcript: 'Pune plumber 8 years' }, '10.99.99.88')
      );
      if (vr.status === 429) hitVoice429 = true;

      const pr = await aiPortfolioPost(
        makeJsonReq(
          'http://localhost/api/ai/portfolio-assist',
          'POST',
          { imageDataUrl: 'data:image/png;base64,AAAA' },
          '10.99.99.88'
        )
      );
      if (pr.status === 429) hitPortfolio429 = true;
    }
    expect(hitVoice429).toBe(true);
    expect(hitPortfolio429).toBe(true);

    // Malformed JSON and invalid validation payloads across authenticated routes
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'worker' }));
    expect(
      (
        await jobsGet(
          new NextRequest(
            'http://localhost/api/jobs?q=wiring&occupation=electrician&city=Pune&urgency=normal&status=open&lat=18.52&lng=73.85&radiusKm=30'
          )
        )
      ).status
    ).toBe(200);
    cookieJar.clear();
    expect((await jobsPost(makeJsonReq('http://localhost/api/jobs', 'POST', {}))).status).toBe(401);

    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'worker' }));
    expect((await reportsPost(makeJsonReq('http://localhost/api/reports', 'POST', { reason: 'bad' }))).status).toBe(400);
    expect((await verifsPost(makeJsonReq('http://localhost/api/verifications', 'POST', { doc_type: 'pan' }))).status).toBe(400);
    await demoSwitchPost(makeJsonReq('http://localhost/api/auth/demo-switch', 'POST', { persona: 'customer' }));
    expect((await jobsPost(new NextRequest('http://localhost/api/jobs', { method: 'POST', body: '{bad' }))).status).toBe(400);

    // Rate limits on reports (>6/min) & reviews (>8/min)
    let report429 = false;
    for (let i = 0; i < 8; i++) {
      const r = await reportsPost(makeJsonReq('http://localhost/api/reports', 'POST', { reason: 'bad' }));
      if (r.status === 429) report429 = true;
    }
    expect(report429).toBe(true);

    let review429 = false;
    for (let i = 0; i < 10; i++) {
      const rv = await reviewsPost(makeJsonReq('http://localhost/api/reviews', 'POST', { quality: 9 }));
      if (rv.status === 429) review429 = true;
    }
    expect(review429).toBe(true);

    // Health checks Supabase configured telemetry path too
    const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const origKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://mock.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'mock-key';
    const sbHealth = await healthGet();
    expect(sbHealth.status).toBe(200);
    expect((await sbHealth.json()).supabaseConfigured).toBe(true);
    process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origKey;
  });
});
