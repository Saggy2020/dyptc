import { z } from 'zod';
import { LanguageCodeSchema } from '@/schemas/domain-schemas';
import { containsFullAadhaar, hasUnsafeXssPayload } from '@/lib/security/sanitize';

/**
 * Shared Zod refinement rejecting 12-digit Aadhaar numbers (DPDP) and active XSS payloads.
 */
export function safeTextField(minLen: number, maxLen: number, label = 'Field') {
  return z
    .string()
    .trim()
    .min(minLen)
    .max(maxLen)
    .refine((val) => !containsFullAadhaar(val), {
      message: `${label} cannot include a 12-digit Aadhaar number (DPDP privacy rule).`,
    })
    .refine((val) => !hasUnsafeXssPayload(val), {
      message: `${label} contains disallowed script or HTML markup.`,
    });
}

export const DemoSwitchSchema = z
  .object({
    persona: z.enum(['worker', 'customer', 'contractor', 'admin']),
  })
  .strict();

export const VerifyOtpSchema = z
  .object({
    channel: z.enum(['phone', 'email']),
    phone: z.string().trim().max(24).optional(),
    email: z.string().trim().email().optional(),
    otp: z.string().trim().min(4).max(8),
    role: z.enum(['worker', 'customer', 'contractor']),
    fullName: safeTextField(2, 80, 'Full name'),
    city: safeTextField(2, 60, 'City').default('Pune'),
  })
  .strict();

export const ProfileUpdateSchema = z
  .object({
    full_name: safeTextField(2, 80, 'Full name'),
    avatar_url: z.string().max(1_500_000).optional(),
    age: z.number().int().min(18).max(85).optional(),
    gender: z.enum(['male', 'female', 'other']).optional(),
    occupation_slug: z.string().trim().min(1).max(60),
    custom_occupation: safeTextField(0, 80, 'Custom occupation').optional(),
    skills: z.array(safeTextField(1, 40, 'Skill')).max(15),
    specialisations: z.array(safeTextField(1, 60, 'Specialisation')).max(12),
    years_experience: z.number().min(0).max(60),
    languages_spoken: z.array(LanguageCodeSchema).min(1),
    city: safeTextField(2, 60, 'City'),
    area: safeTextField(2, 80, 'Area'),
    pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    service_radius_km: z.number().int().min(1).max(200),
    availability: z.enum(['available_now', 'available_from_date', 'busy']),
    available_from_date: z.string().trim().max(24).optional(),
    preferred_work_types: z.array(z.enum(['daily_wage', 'contract', 'per_project', 'long_term'])).min(1),
    expected_wage_min: z.number().int().min(100).max(100_000),
    expected_wage_max: z.number().int().min(100).max(200_000),
    wage_unit: z.enum(['per_day', 'per_hour', 'per_project', 'per_month']),
    tools_owned: z.array(safeTextField(1, 60, 'Tool')).max(20),
    has_own_transport: z.boolean(),
    phone: z.string().trim().max(24).optional(),
    show_phone_public: z.boolean(),
    show_exact_location: z.boolean(),
    bio: safeTextField(0, 600, 'Bio'),
  })
  .strict();

export const MediaItemStrictSchema = z
  .object({
    media_kind: z.enum(['image', 'video']),
    url: z.string().min(5).max(5_000_000),
    is_before_image: z.boolean().default(false),
    is_after_image: z.boolean().default(false),
    caption: safeTextField(0, 200, 'Caption').default(''),
    file_hash_sha256: z.string().max(128).optional(),
    has_exif: z.boolean().optional(),
  })
  .strict();

export const CreateProjectStrictSchema = z
  .object({
    title: safeTextField(3, 120, 'Project title'),
    category: safeTextField(2, 60, 'Category'),
    description: safeTextField(10, 1000, 'Project description'),
    project_date: z.string().trim().min(4).max(20),
    location_area: safeTextField(2, 100, 'Location'),
    duration_label: safeTextField(1, 40, 'Duration'),
    approx_value_inr: z.number().int().min(0).max(50_000_000).optional(),
    materials_tools_used: z.array(safeTextField(1, 50, 'Material/Tool')).max(15),
    client_or_contractor_name: safeTextField(0, 80, 'Client name').optional(),
    media: z.array(MediaItemStrictSchema).min(1).max(6),
  })
  .strict();

export const UpdateJobStatusStrictSchema = z
  .object({
    status: z.enum(['open', 'in_progress', 'completed', 'cancelled', 'expired']),
  })
  .strict();

export const ApplyJobStrictSchema = z
  .object({
    jobId: z.string().trim().min(1).max(80),
    note: safeTextField(0, 400, 'Application note').optional(),
    proposedRateInr: z.number().int().min(100).max(5_000_000).optional(),
  })
  .strict();

export const UpdateApplicationStrictSchema = z
  .object({
    status: z.enum([
      'applied',
      'shortlisted',
      'interview_call',
      'hired',
      'completed',
      'rejected',
      'withdrawn',
    ]),
    note: safeTextField(0, 300, 'Status note').optional(),
  })
  .strict();

export const CreateDirectRequestStrictSchema = z
  .object({
    workerProfileId: z.string().trim().min(1).max(80),
    title: safeTextField(4, 120, 'Request title'),
    description: safeTextField(10, 800, 'Request description'),
    city: safeTextField(2, 60, 'City'),
    area: safeTextField(2, 80, 'Area'),
    proposedBudgetInr: z.number().int().min(100).max(2_000_000).optional(),
    preferredDate: z.string().trim().max(24).optional(),
  })
  .strict();

export const UpdateDirectReqStrictSchema = z
  .object({
    status: z.enum(['pending', 'accepted', 'declined', 'completed', 'cancelled']),
  })
  .strict();

export const ConfirmCompletionStrictSchema = z
  .object({
    applicationId: z.string().trim().max(80).optional(),
    directRequestId: z.string().trim().max(80).optional(),
  })
  .strict()
  .refine((d) => Boolean(d.applicationId || d.directRequestId), {
    message: 'applicationId or directRequestId is required',
  });

export const SendMessageStrictSchema = z
  .object({
    applicationId: z.string().trim().max(80).optional(),
    directRequestId: z.string().trim().max(80).optional(),
    body: safeTextField(0, 1500, 'Message').optional(),
    attachmentUrl: z.string().max(3_500_000).optional(),
    attachmentType: z.enum(['image', 'voice_note']).optional(),
  })
  .strict()
  .refine((d) => Boolean(d.body || d.attachmentUrl), {
    message: 'Message text or attachment is required.',
  });

export const AddEarningStrictSchema = z
  .object({
    title: safeTextField(3, 120, 'Earning title'),
    client_name: safeTextField(2, 80, 'Client name'),
    amount_inr: z.number().int().min(50).max(5_000_000),
    date: z.string().trim().min(4).max(20),
  })
  .strict();

export const EndorseStrictSchema = z
  .object({
    toWorkerProfileId: z.string().trim().min(1).max(80),
    skillNote: safeTextField(6, 300, 'Endorsement note'),
    relationship: safeTextField(1, 40, 'Relationship').default('site_teammate'),
  })
  .strict();

export const ToggleSavedWorkerStrictSchema = z
  .object({
    workerProfileId: z.string().trim().min(1).max(80),
  })
  .strict();

export const ReplyReviewStrictSchema = z
  .object({
    reply: safeTextField(3, 400, 'Review reply'),
  })
  .strict();

export const MarkNotificationsReadStrictSchema = z
  .object({
    id: z.string().trim().max(80).optional(),
    markAll: z.boolean().optional(),
  })
  .strict();

export const AdminVerDecisionStrictSchema = z
  .object({
    decision: z.enum(['approved', 'rejected']),
    reason: safeTextField(3, 300, 'Decision reason'),
  })
  .strict();

export const AdminModerateReportStrictSchema = z
  .object({
    status: z.enum(['under_review', 'resolved', 'dismissed']),
    resolutionNote: safeTextField(3, 400, 'Resolution note'),
    suspendReportedUser: z.boolean().default(false),
  })
  .strict();

export const AdminPortfolioDecisionStrictSchema = z
  .object({
    state: z.enum(['admin_verified', 'customer_confirmed', 'unverified']),
  })
  .strict();

export const LocaleStrictSchema = z
  .object({
    locale: z.enum(['en', 'hi', 'mr']),
  })
  .strict();

export const JobAssistStrictSchema = z
  .object({
    plainDescription: safeTextField(6, 900, 'Description'),
    cityHint: safeTextField(1, 60, 'City').default('Pune'),
  })
  .strict();

export const VoiceOnboardStrictSchema = z
  .object({
    transcript: safeTextField(5, 1200, 'Transcript'),
    uiLang: z.enum(['en', 'hi', 'mr']).default('hi'),
    audioBase64: z.string().max(4_000_000).optional(),
    audioMimeType: z
      .enum(['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg', 'audio/wav'])
      .optional(),
  })
  .strict();

export const PortfolioAssistStrictSchema = z
  .object({
    imageDataUrl: z.string().min(10).max(3_500_000),
    tradeHint: safeTextField(1, 100, 'Trade hint').default('Skilled Craft Work'),
    targetLang: z.enum(['en', 'hi', 'mr']).default('en'),
  })
  .strict();

export const TeamBuilderStrictSchema = z
  .object({
    projectDescription: safeTextField(6, 900, 'Project description'),
    cityHint: safeTextField(1, 60, 'City').default('Pune'),
  })
  .strict();

export const CreateJobStrictSchema = z
  .object({
    title: safeTextField(5, 140, 'Job title'),
    occupation_slug: z.string().trim().min(1).max(60),
    required_skills: z.array(safeTextField(1, 50, 'Skill')).max(12),
    description: safeTextField(15, 1500, 'Job description'),
    workers_needed: z.number().int().min(1).max(200).default(1),
    city: safeTextField(2, 60, 'City'),
    area: safeTextField(2, 80, 'Area'),
    pincode: z.string().regex(/^\d{6}$/, 'Enter valid 6-digit pincode'),
    budget_type: z.enum(['fixed', 'range', 'per_day']),
    budget_min_inr: z.number().int().min(100).max(5_000_000),
    budget_max_inr: z.number().int().min(100).max(10_000_000),
    duration_label: safeTextField(1, 40, 'Duration'),
    start_date: z.string().trim().min(4).max(20),
    urgency: z.enum(['normal', 'urgent', 'today']),
    preferred_language: LanguageCodeSchema.default('hi'),
    site_photo_urls: z.array(z.string().max(2_500_000)).max(4).optional(),
  })
  .strict();

export const CreateReviewStrictSchema = z
  .object({
    applicationId: z.string().trim().max(80).optional(),
    directRequestId: z.string().trim().max(80).optional(),
    quality: z.number().int().min(1).max(5),
    punctuality: z.number().int().min(1).max(5),
    behaviour: z.number().int().min(1).max(5),
    safety: z.number().int().min(1).max(5),
    value_for_money: z.number().int().min(1).max(5),
    comment: safeTextField(10, 800, 'Review comment'),
    photo_urls: z.array(z.string().max(2_500_000)).max(3).optional(),
  })
  .strict();

export const CreateReportStrictSchema = z
  .object({
    reportedUserId: z.string().trim().max(80).optional(),
    reportedWorkerIdCode: z.string().trim().max(40).optional(),
    reportedJobId: z.string().trim().max(80).optional(),
    targetLabel: safeTextField(2, 120, 'Target'),
    reason: z.enum([
      'fake_profile',
      'stock_or_stolen_photos',
      'misconduct',
      'non_payment',
      'harassment',
      'unsafe_site',
      'spam',
    ]),
    details: safeTextField(10, 1000, 'Report details'),
  })
  .strict();

export const SubmitVerStrictSchema = z
  .object({
    target_level: z.enum(['level_2', 'level_3']),
    doc_type: z.enum([
      'aadhaar_last4',
      'pan',
      'eshram',
      'voter_id',
      'driving_license',
      'skill_india',
    ]),
    identifier_input: safeTextField(4, 20, 'Document identifier'),
    submitted_notes: safeTextField(5, 500, 'Verification notes'),
  })
  .strict();

export const GenerateQuizStrictSchema = z
  .object({
    action: z.literal('generate'),
    occupation_slug: z.string().trim().min(1).max(60),
    lang: z.enum(['en', 'hi', 'mr']).default('en'),
  })
  .strict();

export const SubmitAttemptStrictSchema = z
  .object({
    assessmentId: z.string().trim().min(1).max(80),
    answers: z.array(z.number().int().min(0).max(3)).min(1).max(20),
  })
  .strict();

export const NlSearchInputStrictSchema = z
  .object({
    query: safeTextField(2, 400, 'Search query'),
  })
  .strict();
