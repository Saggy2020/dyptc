import {
  CUSTOMERS_AND_ADMIN_SEED,
  JOBS_SEED,
  PORTFOLIO_PROJECTS_SEED,
  REVIEWS_SEED,
  WORKERS_SEED,
} from '@/data/seed';
import type {
  ApplicationSeed,
  AuditLogSeed,
  ChatMessageSeed,
  CustomerSeed,
  DirectRequestSeed,
  EarningsEntrySeed,
  EndorsementSeed,
  JobSeed,
  ModerationReportSeed,
  NotificationSeed,
  PortfolioProjectSeed,
  ReviewSeed,
  VerificationSubmissionSeed,
  WorkHistorySeed,
  WorkerSeed,
} from '@/types/domain';

export interface DemoStoreState {
  workers: WorkerSeed[];
  projects: PortfolioProjectSeed[];
  jobs: JobSeed[];
  reviews: ReviewSeed[];
  customers: CustomerSeed[];
  applications: ApplicationSeed[];
  directRequests: DirectRequestSeed[];
  messages: ChatMessageSeed[];
  notifications: NotificationSeed[];
  earnings: EarningsEntrySeed[];
  verifications: VerificationSubmissionSeed[];
  reports: ModerationReportSeed[];
  auditLogs: AuditLogSeed[];
  workHistory: WorkHistorySeed[];
  endorsements: EndorsementSeed[];
  savedWorkers: Record<string, string[]>;
  qrScansCount: Record<string, number>;
  profileViewsCount: Record<string, number>;
  suspendedUserIds: string[];
}

declare global {
  var __kaamsetuDemoStore: DemoStoreState | undefined;
}

export function getDemoStore(): DemoStoreState {
  if (!globalThis.__kaamsetuDemoStore) {
    const initialApplications: ApplicationSeed[] = [
      {
        id: 'app-1',
        job_id: 'job-1',
        worker_profile_id: 'wp-1',
        worker_id_code: 'KS-MH-26-A7K2P9',
        worker_name: 'Ramesh Kamble',
        worker_occupation: 'Electrician',
        worker_bharosa_score: 96,
        worker_rating: 4.9,
        status: 'shortlisted',
        note: 'I live in Kothrud and carry Havells RCCB & digital tester. Can inspect today evening.',
        proposed_rate_inr: 3200,
        status_timeline: [
          { status: 'applied', at: '2026-12-06T03:20:00Z', note: 'Applied with rate ₹3,200' },
          {
            status: 'shortlisted',
            at: '2026-12-06T04:10:00Z',
            note: 'Shortlisted by Ananya Deshmukh',
          },
        ],
        completed_confirmed_by_worker: false,
        completed_confirmed_by_customer: false,
        created_at: '2026-12-06T03:20:00Z',
        updated_at: '2026-12-06T04:10:00Z',
      },
      {
        id: 'app-2',
        job_id: 'job-2',
        worker_profile_id: 'wp-2',
        worker_id_code: 'KS-MH-26-B4M8R2',
        worker_name: 'Suresh Yadav',
        worker_occupation: 'Mason (Rajmistri)',
        worker_bharosa_score: 94,
        worker_rating: 4.8,
        status: 'hired',
        note: 'Ready with 2 experienced helpers and laser plumb level.',
        proposed_rate_inr: 1050,
        status_timeline: [
          { status: 'applied', at: '2026-12-05T11:00:00Z' },
          { status: 'shortlisted', at: '2026-12-05T13:00:00Z' },
          { status: 'interview_call', at: '2026-12-05T15:30:00Z' },
          { status: 'hired', at: '2026-12-05T18:00:00Z', note: 'Hired by Mehta BuildCon' },
        ],
        completed_confirmed_by_worker: false,
        completed_confirmed_by_customer: false,
        created_at: '2026-12-05T11:00:00Z',
        updated_at: '2026-12-05T18:00:00Z',
      },
      {
        id: 'app-3',
        job_id: 'job-3',
        worker_profile_id: 'wp-3',
        worker_id_code: 'KS-MH-26-C9N3T5',
        worker_name: 'Irfan Ansari',
        worker_occupation: 'Carpenter',
        worker_bharosa_score: 96,
        worker_rating: 4.9,
        status: 'interview_call',
        note: 'Completed 12 modular kitchens in Baner-Balewadi with Hettich hardware.',
        proposed_rate_inr: 35000,
        status_timeline: [
          { status: 'applied', at: '2026-12-05T09:15:00Z' },
          { status: 'shortlisted', at: '2026-12-05T11:30:00Z' },
          { status: 'interview_call', at: '2026-12-05T16:00:00Z' },
        ],
        completed_confirmed_by_worker: false,
        completed_confirmed_by_customer: false,
        created_at: '2026-12-05T09:15:00Z',
        updated_at: '2026-12-05T16:00:00Z',
      },
      {
        id: 'app-4',
        job_id: 'job-4',
        worker_profile_id: 'wp-5',
        worker_id_code: 'KS-MH-26-E6Q4Y8',
        worker_name: 'Laxmi Pawar',
        worker_occupation: 'Painter & Polish',
        worker_bharosa_score: 94,
        worker_rating: 4.9,
        status: 'applied',
        note: 'Includes dust-free vacuum sanding and complete floor masking.',
        proposed_rate_inr: 13800,
        status_timeline: [{ status: 'applied', at: '2026-12-05T07:45:00Z' }],
        completed_confirmed_by_worker: false,
        completed_confirmed_by_customer: false,
        created_at: '2026-12-05T07:45:00Z',
        updated_at: '2026-12-05T07:45:00Z',
      },
    ];

    const initialDirectRequests: DirectRequestSeed[] = [
      {
        id: 'dr-1',
        customer_user_id: 'usr-c-1',
        customer_name: 'Ananya Deshmukh',
        worker_profile_id: 'wp-1',
        worker_id_code: 'KS-MH-26-A7K2P9',
        worker_name: 'Ramesh Kamble',
        title: 'Earthing Check & Balcony Floodlight Point',
        description: 'Quick 2-hour electrical check in Kothrud Karve Statue lane.',
        city: 'Pune',
        area: 'Kothrud',
        proposed_budget_inr: 950,
        preferred_date: '2026-12-08',
        status: 'pending',
        completed_confirmed_by_worker: false,
        completed_confirmed_by_customer: false,
        created_at: '2026-12-06T04:15:00Z',
        updated_at: '2026-12-06T04:15:00Z',
      },
    ];

    const initialMessages: ChatMessageSeed[] = [
      {
        id: 'msg-1',
        application_id: 'app-1',
        sender_user_id: 'usr-c-1',
        sender_name: 'Ananya Deshmukh',
        recipient_user_id: 'usr-w-1',
        body: 'Namaste Ramesh ji, we shortlisted your profile for our Kothrud MCB upgrade. Can you visit around 5:30 PM today?',
        is_read: false,
        created_at: '2026-12-06T04:12:00Z',
      },
      {
        id: 'msg-2',
        application_id: 'app-1',
        sender_user_id: 'usr-w-1',
        sender_name: 'Ramesh Kamble',
        recipient_user_id: 'usr-c-1',
        body: 'Yes madam, I am finishing a site near Paud Road and will reach at 5:30 PM with my Fluke tester.',
        is_read: true,
        created_at: '2026-12-06T04:20:00Z',
      },
      {
        id: 'msg-3',
        application_id: 'app-2',
        sender_user_id: 'usr-c-2',
        sender_name: 'Vikram Mehta',
        recipient_user_id: 'usr-w-2',
        body: 'Suresh ji, please report at Wakad Site Gate 2 at 8:30 AM Monday with your laser level.',
        is_read: true,
        created_at: '2026-12-05T18:05:00Z',
      },
    ];

    const initialNotifications: NotificationSeed[] = [
      {
        id: 'notif-1',
        user_id: 'usr-w-1',
        type: 'application_update',
        title: 'You were Shortlisted!',
        body: 'Ananya Deshmukh shortlisted you for "3BHK Flat MCB Panel Upgrade & Inverter Wiring".',
        action_url: '/jobs/job-1',
        is_read: false,
        created_at: '2026-12-06T04:10:00Z',
      },
      {
        id: 'notif-2',
        user_id: 'usr-w-1',
        type: 'direct_request',
        title: 'New Direct Hire Enquiry',
        body: 'Ananya Deshmukh sent a direct enquiry (₹950) for Kothrud electrical check.',
        action_url: '/dashboard',
        is_read: false,
        created_at: '2026-12-06T04:15:00Z',
      },
      {
        id: 'notif-3',
        user_id: 'usr-w-1',
        type: 'job_match',
        title: 'Urgent Job Match near Kothrud',
        body: 'New electrical job posted 1.8 km from your service area (₹2,800–₹3,600).',
        action_url: '/jobs/job-1',
        is_read: true,
        created_at: '2026-12-06T03:05:00Z',
      },
      {
        id: 'notif-4',
        user_id: 'usr-c-1',
        type: 'message_received',
        title: 'New message from Ramesh Kamble',
        body: 'Ramesh replied about visiting at 5:30 PM today.',
        action_url: '/chat?applicationId=app-1',
        is_read: false,
        created_at: '2026-12-06T04:20:00Z',
      },
      {
        id: 'notif-5',
        user_id: 'usr-c-2',
        type: 'application_update',
        title: 'New Applicant on Baner Modular Kitchen',
        body: 'Irfan Ansari (Bharosa 96/100) applied for your Baner project.',
        action_url: '/jobs/job-3',
        is_read: false,
        created_at: '2026-12-05T09:20:00Z',
      },
    ];

    const initialEarnings: EarningsEntrySeed[] = [
      {
        id: 'earn-1',
        worker_profile_id: 'wp-1',
        title: '2BHK Concealed Rewiring & MCB Board',
        client_name: 'Ananya Deshmukh',
        amount_inr: 18500,
        date: '2026-11-20',
        source: 'platform_confirmed',
      },
      {
        id: 'earn-2',
        worker_profile_id: 'wp-1',
        title: 'Shop LED Track & Inverter Setup',
        client_name: 'Patel Medicals, Kothrud',
        amount_inr: 4200,
        date: '2026-11-29',
        source: 'self_reported',
      },
    ];

    const initialVerifications: VerificationSubmissionSeed[] = [
      {
        id: 'ver-1',
        worker_profile_id: 'wp-4',
        worker_id_code: 'KS-MH-26-D2P7W1',
        worker_name: 'Santosh Kulkarni',
        target_level: 'level_3',
        status: 'pending',
        doc_type: 'eshram',
        masked_identifier: 'ESHRAM-4482',
        submitted_notes: 'Completed bathroom concealed diverter installation with customer confirmation in Hadapsar.',
        ekyc_provider: 'manual_admin_mock_digilocker',
        created_at: '2026-12-05T14:00:00Z',
      },
      {
        id: 'ver-2',
        worker_profile_id: 'wp-8',
        worker_id_code: 'KS-MH-26-H8V6N3',
        worker_name: 'Sunita Devi',
        target_level: 'level_2',
        status: 'pending',
        doc_type: 'aadhaar_last4',
        masked_identifier: 'XXXX-XXXX-7391',
        submitted_notes: 'Aadhaar last 4 digits matched with Katraj address & e-Shram card.',
        ekyc_provider: 'manual_admin_mock_digilocker',
        created_at: '2026-12-06T02:30:00Z',
      },
    ];

    const initialReports: ModerationReportSeed[] = [
      {
        id: 'rep-1',
        reporter_user_id: 'usr-w-2',
        reporter_name: 'Suresh Yadav',
        reported_job_id: 'job-9',
        target_label: 'Delayed Wage Settlement Follow-up (Demo Sample)',
        reason: 'non_payment',
        details: 'Sub-contractor delayed final day settlement by 3 days; raised for mediation check.',
        status: 'open',
        created_at: '2026-12-05T16:40:00Z',
        updated_at: '2026-12-05T16:40:00Z',
      },
    ];

    const initialAuditLogs: AuditLogSeed[] = [
      {
        id: 'aud-1',
        actor_user_id: 'usr-admin-1',
        actor_name: 'Kartik Deshpande (Verifier)',
        action: 'verification_approved',
        entity_type: 'worker_profile',
        entity_id: 'KS-MH-26-A7K2P9',
        summary: 'Approved Level 3 Work & ID Verification for Ramesh Kamble.',
        created_at: '2026-11-21T10:00:00Z',
      },
    ];

    // Also add one ready-to-review dual-confirmed completed application for Ananya & Ramesh!
    initialApplications.push({
      id: 'app-confirmed-demo',
      job_id: 'job-18',
      worker_profile_id: 'wp-1',
      worker_id_code: 'KS-MH-26-A7K2P9',
      worker_name: 'Ramesh Kamble',
      worker_occupation: 'Electrician',
      worker_bharosa_score: 96,
      worker_rating: 4.9,
      status: 'completed',
      note: 'Completed 2-day earthing & breaker audit ahead of schedule.',
      proposed_rate_inr: 3200,
      status_timeline: [
        { status: 'applied', at: '2026-11-26T08:00:00Z' },
        { status: 'hired', at: '2026-11-27T09:00:00Z' },
        { status: 'completed', at: '2026-11-29T18:00:00Z', note: 'Confirmed by both sides' },
      ],
      completed_confirmed_by_worker: true,
      completed_confirmed_by_customer: true,
      created_at: '2026-11-26T08:00:00Z',
      updated_at: '2026-11-29T18:00:00Z',
    });

    const initialWorkHistory: WorkHistorySeed[] = [
      {
        id: 'wh-1',
        worker_profile_id: 'wp-1',
        job_title: '2BHK Concealed Rewiring & 12-Way DB Panel',
        employer_name: 'Ananya Deshmukh',
        city: 'Pune',
        area: 'Kothrud',
        start_date: '2026-11-15',
        end_date: '2026-11-18',
        duration_days: 3,
        wage_paid_inr: 18500,
        is_platform_confirmed: true,
        certificate_code: 'CERT-KS-26-WH001',
      },
      {
        id: 'wh-2',
        worker_profile_id: 'wp-1',
        job_title: 'Clinic Inverter & Surge Earthing Upgrade',
        employer_name: 'Dr. Kulkarni Clinic',
        city: 'Pune',
        area: 'Karve Nagar',
        start_date: '2026-10-20',
        end_date: '2026-10-22',
        duration_days: 2,
        wage_paid_inr: 6400,
        is_platform_confirmed: true,
        certificate_code: 'CERT-KS-26-WH002',
      },
      {
        id: 'wh-3',
        worker_profile_id: 'wp-2',
        job_title: 'Wakad Bungalow Compound Wall & Plaster',
        employer_name: 'Mehta BuildCon & Interiors',
        city: 'Pune',
        area: 'Wakad',
        start_date: '2026-10-30',
        end_date: '2026-11-09',
        duration_days: 10,
        wage_paid_inr: 84000,
        is_platform_confirmed: true,
        certificate_code: 'CERT-KS-26-WH003',
      },
      {
        id: 'wh-4',
        worker_profile_id: 'wp-3',
        job_title: 'L-Shaped HDHMR Modular Kitchen Fitout',
        employer_name: 'Kulkarni Residence',
        city: 'Pune',
        area: 'Baner',
        start_date: '2026-11-11',
        end_date: '2026-11-22',
        duration_days: 11,
        wage_paid_inr: 145000,
        is_platform_confirmed: true,
        certificate_code: 'CERT-KS-26-WH004',
      },
    ];

    const initialEndorsements: EndorsementSeed[] = [
      {
        id: 'end-1',
        from_worker_id: 'wp-2',
        from_worker_name: 'Suresh Yadav',
        from_worker_occupation: 'Mason (Rajmistri)',
        to_worker_id: 'wp-1',
        skill_note: 'Worked together on 2 Pune bungalow sites — cleanest conduit chasing and safety earthing.',
        relationship: 'site_teammate',
        created_at: '2026-11-25T09:00:00Z',
      },
      {
        id: 'end-2',
        from_worker_id: 'wp-1',
        from_worker_name: 'Ramesh Kamble',
        from_worker_occupation: 'Electrician',
        to_worker_id: 'wp-3',
        skill_note: 'Always marks accurate modular kitchen switch cutouts before wiring handover.',
        relationship: 'site_teammate',
        created_at: '2026-11-26T14:00:00Z',
      },
    ];

    globalThis.__kaamsetuDemoStore = {
      workers: structuredClone(WORKERS_SEED),
      projects: structuredClone(PORTFOLIO_PROJECTS_SEED),
      jobs: structuredClone(JOBS_SEED),
      reviews: structuredClone(REVIEWS_SEED),
      customers: structuredClone(CUSTOMERS_AND_ADMIN_SEED),
      applications: initialApplications,
      directRequests: initialDirectRequests,
      messages: initialMessages,
      notifications: initialNotifications,
      earnings: initialEarnings,
      verifications: initialVerifications,
      reports: initialReports,
      auditLogs: initialAuditLogs,
      workHistory: initialWorkHistory,
      endorsements: initialEndorsements,
      savedWorkers: {
        'usr-c-1': ['wp-1', 'wp-3'],
        'usr-c-2': ['wp-2', 'wp-5'],
      },
      qrScansCount: {
        'wp-1': 34,
        'wp-2': 19,
        'wp-3': 27,
      },
      profileViewsCount: {
        'wp-1': 142,
        'wp-2': 98,
        'wp-3': 115,
      },
      suspendedUserIds: [],
    };
  }
  return globalThis.__kaamsetuDemoStore;
}
