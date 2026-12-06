import { z } from 'zod';

export const LanguageCodeSchema = z.enum(['en', 'hi', 'mr', 'ta', 'te', 'kn', 'bn', 'gu']);
export const UiLanguageSchema = z.enum(['en', 'hi', 'mr']);

export const SendOtpSchema = z
  .object({
    channel: z.enum(['phone', 'email']),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    dpdpConsent: z.literal(true, {
      message: 'DPDP consent is required to continue.',
    }),
  })
  .strict()
  .refine(
    (d) =>
      (d.channel === 'phone' &&
        Boolean(d.phone) &&
        /^[6-9]\d{9}$/.test(d.phone!.replace(/\D/g, '').slice(-10))) ||
      (d.channel === 'email' && Boolean(d.email)),
    { message: 'Enter a valid 10-digit Indian mobile number or email address.' }
  );

export const VerifyOtpSchema = z
  .object({
    channel: z.enum(['phone', 'email']),
    phone: z.string().optional(),
    email: z.string().optional(),
    otp: z.string().trim().min(4).max(8),
    role: z.enum(['worker', 'customer', 'contractor']),
    fullName: z.string().trim().min(2).max(80),
    city: z.string().trim().min(2).max(60).default('Pune'),
  })
  .strict()
  .refine(
    (d) =>
      (d.channel === 'phone' &&
        Boolean(d.phone) &&
        /^[6-9]\d{9}$/.test(d.phone!.replace(/\D/g, '').slice(-10))) ||
      (d.channel === 'email' && Boolean(d.email && d.email.includes('@'))),
    { message: 'Matching phone number or email address is required for OTP verification.' }
  );

export const DemoSwitchSchema = z
  .object({
    persona: z.enum(['worker', 'customer', 'contractor', 'admin']),
  })
  .strict();

export const ProfileUpdateSchema = z
  .object({
    full_name: z.string().trim().min(2).max(80),
    avatar_url: z.string().max(1_500_000).optional(),
    age: z.number().int().min(18).max(85).optional(),
    gender: z.enum(['male', 'female', 'other']).optional(),
    occupation_slug: z.string().trim().min(1).max(60),
    custom_occupation: z.string().trim().max(80).optional(),
    skills: z.array(z.string().trim().min(1).max(40)).max(15),
    specialisations: z.array(z.string().trim().min(1).max(60)).max(12),
    years_experience: z.number().min(0).max(60),
    languages_spoken: z.array(LanguageCodeSchema).min(1),
    city: z.string().trim().min(2).max(60),
    area: z.string().trim().min(2).max(80),
    pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    service_radius_km: z.number().int().min(1).max(200),
    availability: z.enum(['available_now', 'available_from_date', 'busy']),
    available_from_date: z.string().max(20).optional(),
    preferred_work_types: z
      .array(z.enum(['daily_wage', 'contract', 'per_project', 'long_term']))
      .min(1),
    expected_wage_min: z.number().int().min(100).max(100_000),
    expected_wage_max: z.number().int().min(100).max(200_000),
    wage_unit: z.enum(['per_day', 'per_hour', 'per_project', 'per_month']),
    tools_owned: z.array(z.string().trim().min(1).max(60)).max(20),
    has_own_transport: z.boolean(),
    phone: z.string().max(20).optional(),
    show_phone_public: z.boolean(),
    show_exact_location: z.boolean(),
    bio: z.string().trim().max(600),
  })
  .strict();

export const CreateJobSchema = z
  .object({
    title: z.string().trim().min(5).max(140),
    occupation_slug: z.string().trim().min(1).max(60),
    required_skills: z.array(z.string().trim().min(1).max(50)).max(12),
    description: z.string().trim().min(15).max(1500),
    workers_needed: z.number().int().min(1).max(200).default(1),
    city: z.string().trim().min(2).max(60),
    area: z.string().trim().min(2).max(80),
    pincode: z.string().regex(/^\d{6}$/, 'Enter valid 6-digit pincode'),
    budget_type: z.enum(['fixed', 'range', 'per_day']),
    budget_min_inr: z.number().int().min(100).max(5_000_000),
    budget_max_inr: z.number().int().min(100).max(10_000_000),
    duration_label: z.string().trim().min(1).max(40),
    start_date: z.string().min(4).max(20),
    urgency: z.enum(['normal', 'urgent', 'today']),
    preferred_language: LanguageCodeSchema.default('hi'),
    site_photo_urls: z.array(z.string().max(2_500_000)).max(4).optional(),
  })
  .strict();

export const CreateReviewSchema = z
  .object({
    applicationId: z.string().min(1).optional(),
    directRequestId: z.string().min(1).optional(),
    quality: z.number().int().min(1).max(5),
    punctuality: z.number().int().min(1).max(5),
    behaviour: z.number().int().min(1).max(5),
    safety: z.number().int().min(1).max(5),
    value_for_money: z.number().int().min(1).max(5),
    comment: z.string().trim().min(10).max(800),
    photo_urls: z.array(z.string().max(2_500_000)).max(3).optional(),
  })
  .strict()
  .refine((d) => Boolean(d.applicationId || d.directRequestId), {
    message: 'applicationId or directRequestId is required',
  });

export const SubmitVerSchema = z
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
    identifier_input: z.string().trim().min(4).max(20),
    submitted_notes: z.string().trim().min(5).max(500),
  })
  .strict();

export const NlSearchInputSchema = z
  .object({
    query: z.string().trim().min(2).max(400),
  })
  .strict();

export const WorkerSearchQuerySchema = z
  .object({
    q: z.string().trim().max(200).optional(),
    occupation: z.string().trim().max(60).optional(),
    city: z.string().trim().max(60).optional(),
    pincode: z.string().trim().max(6).optional(),
    minExp: z.coerce.number().min(0).max(60).optional(),
    maxWage: z.coerce.number().min(100).max(200_000).optional(),
    minRating: z.coerce.number().min(0).max(5).optional(),
    availability: z.enum(['all', 'available_now', 'available_from_date', 'busy']).optional(),
    verification: z.enum(['all', 'level_0', 'level_1', 'level_2', 'level_3']).optional(),
    language: z.union([z.literal('all'), LanguageCodeSchema]).optional(),
    hasPortfolio: z.boolean().optional(),
    hasOwnTools: z.boolean().optional(),
    hasOwnTransport: z.boolean().optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().min(1).max(500).optional(),
    sort: z
      .enum(['best_match', 'nearest', 'highest_rated', 'most_experienced', 'recently_active'])
      .optional(),
  })
  .strict();
