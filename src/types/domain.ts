export type UserRole = 'worker' | 'customer' | 'contractor' | 'admin';
export type LanguageCode = 'en' | 'hi' | 'mr' | 'ta' | 'te' | 'kn' | 'bn' | 'gu';
export type AvailabilityStatus = 'available_now' | 'available_from_date' | 'busy';
export type WorkType = 'daily_wage' | 'contract' | 'per_project' | 'long_term';
export type WageUnit = 'per_day' | 'per_hour' | 'per_project' | 'per_month';
export type VerificationLevel = 'level_0' | 'level_1' | 'level_2' | 'level_3';
export type PortfolioVerificationState = 'unverified' | 'customer_confirmed' | 'admin_verified';
export type JobStatus = 'open' | 'in_progress' | 'completed' | 'cancelled' | 'expired';
export type UrgencyLevel = 'normal' | 'urgent' | 'today';
export type ApplicationStatus =
  | 'applied'
  | 'shortlisted'
  | 'interview_call'
  | 'hired'
  | 'completed'
  | 'rejected'
  | 'withdrawn';

export type DirectRequestStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'completed'
  | 'cancelled';

export type NotificationType =
  | 'job_match'
  | 'application_update'
  | 'direct_request'
  | 'message_received'
  | 'review_received'
  | 'verification_update'
  | 'badge_earned'
  | 'system_alert';

export interface StatusTimelineEntry {
  status: string;
  at: string;
  note?: string;
}

export interface ApplicationSeed {
  id: string;
  job_id: string;
  worker_profile_id: string;
  worker_id_code: string;
  worker_name: string;
  worker_occupation: string;
  worker_bharosa_score: number;
  worker_rating: number;
  status: ApplicationStatus;
  note?: string;
  proposed_rate_inr?: number;
  status_timeline: StatusTimelineEntry[];
  completed_confirmed_by_worker: boolean;
  completed_confirmed_by_customer: boolean;
  created_at: string;
  updated_at: string;
}

export interface DirectRequestSeed {
  id: string;
  customer_user_id: string;
  customer_name: string;
  worker_profile_id: string;
  worker_id_code: string;
  worker_name: string;
  title: string;
  description: string;
  city: string;
  area: string;
  proposed_budget_inr?: number;
  preferred_date?: string;
  status: DirectRequestStatus;
  completed_confirmed_by_worker: boolean;
  completed_confirmed_by_customer: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageSeed {
  id: string;
  application_id?: string;
  direct_request_id?: string;
  sender_user_id: string;
  sender_name: string;
  recipient_user_id: string;
  body?: string;
  attachment_url?: string;
  attachment_type?: 'image' | 'voice_note';
  is_read: boolean;
  created_at: string;
}

export interface NotificationSeed {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  action_url?: string;
  is_read: boolean;
  created_at: string;
}

export interface EarningsEntrySeed {
  id: string;
  worker_profile_id: string;
  title: string;
  client_name: string;
  amount_inr: number;
  date: string;
  source: 'platform_confirmed' | 'self_reported';
}

export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'expired';
export type IdDocType =
  | 'aadhaar_last4'
  | 'pan'
  | 'eshram'
  | 'voter_id'
  | 'driving_license'
  | 'skill_india';

export interface VerificationSubmissionSeed {
  id: string;
  worker_profile_id: string;
  worker_id_code: string;
  worker_name: string;
  target_level: VerificationLevel;
  status: VerificationStatus;
  doc_type: IdDocType;
  masked_identifier: string;
  submitted_notes: string;
  ekyc_provider: string;
  decision_reason?: string;
  reviewed_at?: string;
  created_at: string;
}

export type ReportReason =
  | 'fake_profile'
  | 'stock_or_stolen_photos'
  | 'misconduct'
  | 'non_payment'
  | 'harassment'
  | 'unsafe_site'
  | 'spam';

export type ReportStatus = 'open' | 'under_review' | 'resolved' | 'dismissed';

export interface ModerationReportSeed {
  id: string;
  reporter_user_id: string;
  reporter_name: string;
  reported_user_id?: string;
  reported_worker_id_code?: string;
  reported_job_id?: string;
  target_label: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  resolution_note?: string;
  created_at: string;
  updated_at: string;
}

export interface AuditLogSeed {
  id: string;
  actor_user_id: string;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  created_at: string;
}

export interface WorkHistorySeed {
  id: string;
  worker_profile_id: string;
  job_title: string;
  employer_name: string;
  city: string;
  area: string;
  start_date: string;
  end_date: string;
  duration_days: number;
  wage_paid_inr: number;
  is_platform_confirmed: boolean;
  certificate_code: string;
}

export interface EndorsementSeed {
  id: string;
  from_worker_id: string;
  from_worker_name: string;
  from_worker_occupation: string;
  to_worker_id: string;
  skill_note: string;
  relationship: string;
  created_at: string;
}

export interface OccupationSeed {
  id: string;
  slug: string;
  name_en: string;
  name_hi: string;
  name_mr: string;
  icon_key: string;
  category: string;
  min_daily_wage_inr: number;
  recommended_daily_wage_inr: number;
  safety_checklist: string[];
}

export interface PortfolioMediaItem {
  id: string;
  media_kind: 'image' | 'video';
  url: string;
  is_before_image: boolean;
  is_after_image: boolean;
  caption: string;
  authenticity_flag: 'ok' | 'duplicate_hash' | 'missing_exif_stock_risk' | 'reviewed_clear';
}

export interface PortfolioProjectSeed {
  id: string;
  worker_profile_id: string;
  title: string;
  title_hi: string;
  title_mr: string;
  category: string;
  description: string;
  project_date: string;
  location_area: string;
  duration_label: string;
  approx_value_inr: number;
  materials_tools_used: string[];
  client_or_contractor_name?: string;
  verification_state: PortfolioVerificationState;
  ai_assisted: boolean;
  ai_quality_tag?: string;
  has_before_after: boolean;
  media: PortfolioMediaItem[];
}

export interface BharosaBreakdown {
  verification_pts: number; // max 25
  jobs_pts: number; // max 20
  rating_pts: number; // max 20
  repeat_customers_pts: number; // max 10
  portfolio_pts: number; // max 10
  response_pts: number; // max 10
  completeness_pts: number; // max 5
}

export interface WorkerSeed {
  id: string;
  user_id: string;
  worker_id: string;
  full_name: string;
  phone: string;
  email: string;
  avatar_url: string;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  occupation_slug: string;
  occupation_en: string;
  occupation_hi: string;
  occupation_mr: string;
  skills: string[];
  specialisations: string[];
  years_experience: number;
  languages_spoken: LanguageCode[];
  state_code: string;
  city: string;
  area: string;
  pincode: string;
  latitude: number;
  longitude: number;
  service_radius_km: number;
  availability: AvailabilityStatus;
  available_from_date?: string;
  preferred_work_types: WorkType[];
  expected_wage_min: number;
  expected_wage_max: number;
  wage_unit: WageUnit;
  tools_owned: string[];
  has_own_tools: boolean;
  has_own_transport: boolean;
  show_phone_public: boolean;
  show_exact_location: boolean;
  bio: string;
  bio_hi: string;
  bio_mr: string;
  verification_level: VerificationLevel;
  bharosa_score: number;
  bharosa_breakdown: BharosaBreakdown;
  rating_avg: number;
  reviews_count: number;
  jobs_completed_count: number;
  repeat_customers_count: number;
  portfolio_count: number;
  avg_response_minutes: number;
  profile_completeness: number;
  badges: string[];
  voice_onboarded: boolean;
  last_active_at: string;
}

export interface CustomerSeed {
  id: string;
  user_id: string;
  full_name: string;
  role: 'customer' | 'contractor' | 'admin';
  phone: string;
  email: string;
  is_business: boolean;
  company_name?: string;
  city: string;
  area: string;
  pincode: string;
  verified_payer_badge: boolean;
}

export interface JobSeed {
  id: string;
  poster_user_id: string;
  poster_name: string;
  poster_is_business: boolean;
  occupation_slug: string;
  title: string;
  category: string;
  required_skills: string[];
  description: string;
  workers_needed: number;
  workers_hired: number;
  city: string;
  area: string;
  pincode: string;
  latitude: number;
  longitude: number;
  budget_type: 'fixed' | 'range' | 'per_day';
  budget_min_inr: number;
  budget_max_inr: number;
  duration_label: string;
  start_date: string;
  urgency: UrgencyLevel;
  preferred_language: LanguageCode;
  status: JobStatus;
  site_photo_urls?: string[];
  below_benchmark_flag?: boolean;
  applications_count: number;
  created_at: string;
}

export interface ReviewSeed {
  id: string;
  worker_profile_id: string;
  reviewer_user_id?: string;
  reviewer_name: string;
  reviewer_city: string;
  application_id?: string;
  direct_request_id?: string;
  job_title: string;
  overall_rating: number;
  quality: number;
  punctuality: number;
  behaviour: number;
  safety: number;
  value_for_money: number;
  comment: string;
  photo_urls?: string[];
  worker_reply?: string;
  worker_replied_at?: string;
  ai_moderation_status?: 'clean' | 'flagged_spam' | 'flagged_abuse' | 'reviewed';
  created_at: string;
}

export interface SessionUser {
  id: string;
  role: UserRole;
  fullName: string;
  phone?: string;
  email?: string;
  preferredLanguage: AppLocaleSafe;
  workerId?: string;
  workerProfileId?: string;
  city?: string;
  isDemo: boolean;
  dpdpConsented: boolean;
}

export type AppLocaleSafe = 'en' | 'hi' | 'mr';
