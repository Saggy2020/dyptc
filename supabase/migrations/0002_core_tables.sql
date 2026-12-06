-- ==============================================================================
-- KAAM-SETU Migration 0002: Core Tables, Constraints & Indexes
-- Covers all 28 domain tables for digital identity, portfolios, jobs, trust & AI
-- ==============================================================================

-- Utility trigger function for updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. USERS (Core account linked to auth.users or demo identity)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  role user_role NOT NULL DEFAULT 'worker',
  full_name TEXT NOT NULL,
  phone TEXT UNIQUE,
  email TEXT UNIQUE,
  preferred_language language_code NOT NULL DEFAULT 'en',
  avatar_url TEXT,
  is_phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  dpdp_consent_at TIMESTAMPTZ,
  low_bandwidth_pref BOOLEAN NOT NULL DEFAULT FALSE,
  large_text_pref BOOLEAN NOT NULL DEFAULT FALSE,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_contact_check CHECK (phone IS NOT NULL OR email IS NOT NULL)
);

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_last_active ON users(last_active_at DESC);

-- 2. OCCUPATIONS (Master trades directory with multilingual labels & wage benchmarks)
CREATE TABLE occupations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  icon_key TEXT NOT NULL,
  category TEXT NOT NULL,
  min_daily_wage_inr INTEGER NOT NULL DEFAULT 500,
  recommended_daily_wage_inr INTEGER NOT NULL DEFAULT 800,
  safety_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. SKILLS (Master skill tags mapped to occupations)
CREATE TABLE skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  occupation_id UUID REFERENCES occupations(id) ON DELETE SET NULL,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_skills_occupation ON skills(occupation_id);

-- 4. WORKER_PROFILES (Digital Professional Identity)
CREATE TABLE worker_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  worker_id TEXT NOT NULL UNIQUE CHECK (worker_id ~ '^KS-[A-Z]{2}-[0-9]{2}-[A-Z0-9]{6}$'),
  occupation_id UUID REFERENCES occupations(id) ON DELETE SET NULL,
  custom_occupation TEXT,
  age INTEGER CHECK (age IS NULL OR (age >= 18 AND age <= 85)),
  gender TEXT CHECK (gender IS NULL OR gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  bio TEXT,
  bio_hi TEXT,
  bio_mr TEXT,
  specialisations TEXT[] NOT NULL DEFAULT '{}',
  years_experience NUMERIC(4,1) NOT NULL DEFAULT 0 CHECK (years_experience >= 0 AND years_experience <= 65),
  languages_spoken language_code[] NOT NULL DEFAULT ARRAY['hi']::language_code[],
  state_code TEXT NOT NULL DEFAULT 'MH',
  city TEXT NOT NULL,
  area TEXT NOT NULL,
  pincode TEXT NOT NULL CHECK (pincode ~ '^[0-9]{6}$'),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  service_radius_km INTEGER NOT NULL DEFAULT 15 CHECK (service_radius_km BETWEEN 1 AND 200),
  availability availability_status NOT NULL DEFAULT 'available_now',
  available_from_date DATE,
  preferred_work_types work_type[] NOT NULL DEFAULT ARRAY['daily_wage', 'per_project']::work_type[],
  expected_wage_min INTEGER NOT NULL DEFAULT 600 CHECK (expected_wage_min >= 0),
  expected_wage_max INTEGER NOT NULL DEFAULT 900 CHECK (expected_wage_max >= expected_wage_min),
  wage_unit wage_unit NOT NULL DEFAULT 'per_day',
  tools_owned TEXT[] NOT NULL DEFAULT '{}',
  has_own_tools BOOLEAN NOT NULL DEFAULT FALSE,
  has_own_transport BOOLEAN NOT NULL DEFAULT FALSE,
  whatsapp_number TEXT,
  show_phone_public BOOLEAN NOT NULL DEFAULT FALSE,
  show_exact_location BOOLEAN NOT NULL DEFAULT FALSE,
  verification_level verification_level NOT NULL DEFAULT 'level_1',
  bharosa_score INTEGER NOT NULL DEFAULT 35 CHECK (bharosa_score BETWEEN 0 AND 100),
  bharosa_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  rating_avg NUMERIC(3,2) NOT NULL DEFAULT 0 CHECK (rating_avg >= 0 AND rating_avg <= 5),
  reviews_count INTEGER NOT NULL DEFAULT 0,
  jobs_completed_count INTEGER NOT NULL DEFAULT 0,
  repeat_customers_count INTEGER NOT NULL DEFAULT 0,
  portfolio_count INTEGER NOT NULL DEFAULT 0,
  avg_response_minutes INTEGER NOT NULL DEFAULT 60,
  profile_completeness INTEGER NOT NULL DEFAULT 25 CHECK (profile_completeness BETWEEN 0 AND 100),
  voice_onboarded BOOLEAN NOT NULL DEFAULT FALSE,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_worker_profiles_worker_id ON worker_profiles(worker_id);
CREATE INDEX idx_worker_profiles_occupation ON worker_profiles(occupation_id);
CREATE INDEX idx_worker_profiles_city_area ON worker_profiles(city, area);
CREATE INDEX idx_worker_profiles_pincode ON worker_profiles(pincode);
CREATE INDEX idx_worker_profiles_coords ON worker_profiles(latitude, longitude);
CREATE INDEX idx_worker_profiles_availability ON worker_profiles(availability);
CREATE INDEX idx_worker_profiles_rating ON worker_profiles(rating_avg DESC);
CREATE INDEX idx_worker_profiles_bharosa ON worker_profiles(bharosa_score DESC);
CREATE INDEX idx_worker_profiles_verification ON worker_profiles(verification_level);
CREATE INDEX idx_worker_profiles_specs_gin ON worker_profiles USING GIN(specialisations);

-- 5. WORKER_SKILLS (Many-to-many skill mapping with proficiency)
CREATE TABLE worker_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  years_used NUMERIC(4,1) DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(worker_profile_id, skill_id)
);

CREATE INDEX idx_worker_skills_worker ON worker_skills(worker_profile_id);
CREATE INDEX idx_worker_skills_skill ON worker_skills(skill_id);

-- 6. CUSTOMER_PROFILES (Homeowners & Contractors/Businesses)
CREATE TABLE customer_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  is_business BOOLEAN NOT NULL DEFAULT FALSE,
  company_name TEXT,
  gstin_masked TEXT,
  city TEXT NOT NULL,
  area TEXT NOT NULL,
  pincode TEXT CHECK (pincode IS NULL OR pincode ~ '^[0-9]{6}$'),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  jobs_posted_count INTEGER NOT NULL DEFAULT 0,
  workers_hired_count INTEGER NOT NULL DEFAULT 0,
  verified_payer_badge BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_customer_profiles_city ON customer_profiles(city);

-- 7. PORTFOLIO_PROJECTS (Completed work showcase entries)
CREATE TABLE portfolio_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  occupation_id UUID REFERENCES occupations(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  title_hi TEXT,
  title_mr TEXT,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  description_hi TEXT,
  description_mr TEXT,
  project_date DATE,
  location_area TEXT NOT NULL,
  duration_label TEXT,
  approx_value_inr INTEGER CHECK (approx_value_inr IS NULL OR approx_value_inr >= 0),
  materials_tools_used TEXT[] NOT NULL DEFAULT '{}',
  client_or_contractor_name TEXT,
  verification_state portfolio_verification_state NOT NULL DEFAULT 'unverified',
  ai_assisted BOOLEAN NOT NULL DEFAULT FALSE,
  ai_quality_tag TEXT,
  has_before_after BOOLEAN NOT NULL DEFAULT FALSE,
  likes_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_portfolio_projects_worker ON portfolio_projects(worker_profile_id);
CREATE INDEX idx_portfolio_projects_category ON portfolio_projects(category);
CREATE INDEX idx_portfolio_projects_verification ON portfolio_projects(verification_state);

-- 8. PORTFOLIO_MEDIA (Photos/Videos + Authenticity hashes/EXIF flags)
CREATE TABLE portfolio_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES portfolio_projects(id) ON DELETE CASCADE,
  media_kind media_kind NOT NULL DEFAULT 'image',
  url TEXT NOT NULL,
  thumbnail_url TEXT,
  is_before_image BOOLEAN NOT NULL DEFAULT FALSE,
  is_after_image BOOLEAN NOT NULL DEFAULT FALSE,
  pair_group_id UUID,
  caption TEXT,
  file_hash_sha256 TEXT,
  exif_captured_at TIMESTAMPTZ,
  exif_camera_make TEXT,
  authenticity_flag TEXT CHECK (authenticity_flag IS NULL OR authenticity_flag IN ('ok', 'duplicate_hash', 'missing_exif_stock_risk', 'reviewed_clear')),
  width INTEGER,
  height INTEGER,
  size_bytes INTEGER,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_portfolio_media_project ON portfolio_media(project_id);
CREATE INDEX idx_portfolio_media_hash ON portfolio_media(file_hash_sha256);

-- 9. JOBS (Customer & Contractor opportunities)
CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poster_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  occupation_id UUID REFERENCES occupations(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  workers_needed INTEGER NOT NULL DEFAULT 1 CHECK (workers_needed BETWEEN 1 AND 200),
  workers_hired INTEGER NOT NULL DEFAULT 0 CHECK (workers_hired >= 0),
  city TEXT NOT NULL,
  area TEXT NOT NULL,
  pincode TEXT CHECK (pincode IS NULL OR pincode ~ '^[0-9]{6}$'),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  budget_type budget_type NOT NULL DEFAULT 'range',
  budget_min_inr INTEGER NOT NULL CHECK (budget_min_inr >= 0),
  budget_max_inr INTEGER CHECK (budget_max_inr IS NULL OR budget_max_inr >= budget_min_inr),
  duration_label TEXT NOT NULL,
  start_date DATE,
  urgency urgency_level NOT NULL DEFAULT 'normal',
  site_photo_urls TEXT[] NOT NULL DEFAULT '{}',
  preferred_language language_code NOT NULL DEFAULT 'hi',
  status job_status NOT NULL DEFAULT 'open',
  ai_assisted BOOLEAN NOT NULL DEFAULT FALSE,
  below_benchmark_flag BOOLEAN NOT NULL DEFAULT FALSE,
  applications_count INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_jobs_poster ON jobs(poster_user_id);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_jobs_occupation ON jobs(occupation_id);
CREATE INDEX idx_jobs_city ON jobs(city);
CREATE INDEX idx_jobs_coords ON jobs(latitude, longitude);
CREATE INDEX idx_jobs_created ON jobs(created_at DESC);

-- 10. JOB_SKILLS
CREATE TABLE job_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  UNIQUE(job_id, skill_id)
);

-- 11. APPLICATIONS (Pipeline: Applied -> Shortlisted -> Interview/Call -> Hired -> Completed -> Rejected)
CREATE TABLE applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  status application_status NOT NULL DEFAULT 'applied',
  note TEXT,
  proposed_rate_inr INTEGER CHECK (proposed_rate_inr IS NULL OR proposed_rate_inr >= 0),
  status_timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
  completed_confirmed_by_worker BOOLEAN NOT NULL DEFAULT FALSE,
  completed_confirmed_by_customer BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(job_id, worker_profile_id)
);

CREATE INDEX idx_applications_job ON applications(job_id);
CREATE INDEX idx_applications_worker ON applications(worker_profile_id);
CREATE INDEX idx_applications_status ON applications(status);

-- 12. DIRECT_REQUESTS (Customer direct hire enquiry from worker profile)
CREATE TABLE direct_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  city TEXT NOT NULL,
  area TEXT NOT NULL,
  proposed_budget_inr INTEGER CHECK (proposed_budget_inr IS NULL OR proposed_budget_inr >= 0),
  preferred_date DATE,
  status direct_request_status NOT NULL DEFAULT 'pending',
  completed_confirmed_by_worker BOOLEAN NOT NULL DEFAULT FALSE,
  completed_confirmed_by_customer BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_direct_requests_customer ON direct_requests(customer_user_id);
CREATE INDEX idx_direct_requests_worker ON direct_requests(worker_profile_id);

-- 13. MESSAGES (In-app chat per application or direct request: text, image, voice note)
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID REFERENCES applications(id) ON DELETE CASCADE,
  direct_request_id UUID REFERENCES direct_requests(id) ON DELETE CASCADE,
  sender_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT,
  attachment_url TEXT,
  attachment_type TEXT CHECK (attachment_type IS NULL OR attachment_type IN ('image', 'voice_note')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT messages_thread_check CHECK (application_id IS NOT NULL OR direct_request_id IS NOT NULL)
);

CREATE INDEX idx_messages_application ON messages(application_id, created_at);
CREATE INDEX idx_messages_direct_request ON messages(direct_request_id, created_at);
CREATE INDEX idx_messages_recipient_unread ON messages(recipient_user_id, is_read);

-- 14. REVIEWS (Tied strictly to confirmed completed jobs/direct requests)
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  reviewer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  application_id UUID UNIQUE REFERENCES applications(id) ON DELETE SET NULL,
  direct_request_id UUID UNIQUE REFERENCES direct_requests(id) ON DELETE SET NULL,
  overall_rating NUMERIC(2,1) NOT NULL CHECK (overall_rating >= 1 AND overall_rating <= 5),
  comment TEXT NOT NULL,
  photo_urls TEXT[] NOT NULL DEFAULT '{}',
  worker_reply TEXT,
  worker_replied_at TIMESTAMPTZ,
  is_verified_hire BOOLEAN NOT NULL DEFAULT TRUE,
  ai_moderation_status TEXT NOT NULL DEFAULT 'clean' CHECK (ai_moderation_status IN ('clean', 'flagged_spam', 'flagged_abuse', 'reviewed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reviews_worker ON reviews(worker_profile_id, created_at DESC);

-- 15. REVIEW_RATINGS (Multi-dimensional ratings: quality, punctuality, behaviour, safety, value)
CREATE TABLE review_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID NOT NULL UNIQUE REFERENCES reviews(id) ON DELETE CASCADE,
  quality SMALLINT NOT NULL CHECK (quality BETWEEN 1 AND 5),
  punctuality SMALLINT NOT NULL CHECK (punctuality BETWEEN 1 AND 5),
  behaviour SMALLINT NOT NULL CHECK (behaviour BETWEEN 1 AND 5),
  safety SMALLINT NOT NULL CHECK (safety BETWEEN 1 AND 5),
  value_for_money SMALLINT NOT NULL CHECK (value_for_money BETWEEN 1 AND 5)
);

-- 16. VERIFICATIONS (Level 1/2/3 verification workflow queue)
CREATE TABLE verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  target_level verification_level NOT NULL,
  status verification_status NOT NULL DEFAULT 'pending',
  submitted_notes TEXT,
  reviewer_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  decision_reason TEXT,
  ekyc_provider TEXT NOT NULL DEFAULT 'manual_admin_mock_digilocker',
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_verifications_status ON verifications(status, created_at);
CREATE INDEX idx_verifications_worker ON verifications(worker_profile_id);

-- 17. ID_DOCUMENTS (Minimal data only: NEVER store full Aadhaar numbers)
CREATE TABLE id_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_id UUID NOT NULL REFERENCES verifications(id) ON DELETE CASCADE,
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  doc_type id_doc_type NOT NULL,
  masked_identifier TEXT NOT NULL CHECK (length(masked_identifier) <= 12),
  storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. REPORTS (Moderation, fake profiles, non-payment, misconduct)
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reported_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  reported_job_id UUID REFERENCES jobs(id) ON DELETE CASCADE,
  reason report_reason NOT NULL,
  details TEXT NOT NULL,
  evidence_urls TEXT[] NOT NULL DEFAULT '{}',
  status report_status NOT NULL DEFAULT 'open',
  moderator_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  resolution_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reports_status ON reports(status, created_at);

-- 19. NOTIFICATIONS
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  action_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read, created_at DESC);

-- 20. SAVED_WORKERS (Customer shortlist / bookmarks)
CREATE TABLE saved_workers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(customer_user_id, worker_profile_id)
);

-- 21. ENDORSEMENTS (Peer worker-to-worker vouching, rate-limited)
CREATE TABLE endorsements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_worker_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  to_worker_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  skill_note TEXT NOT NULL,
  relationship TEXT NOT NULL DEFAULT 'co_worker',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(from_worker_id, to_worker_id),
  CONSTRAINT endorsements_no_self CHECK (from_worker_id <> to_worker_id)
);

-- 22. SKILL_ASSESSMENTS (Trade-specific practical question banks)
CREATE TABLE skill_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  occupation_id UUID REFERENCES occupations(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,
  title_hi TEXT NOT NULL,
  title_mr TEXT NOT NULL,
  tier assessment_tier NOT NULL DEFAULT 'level_1',
  pass_percentage INTEGER NOT NULL DEFAULT 70,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. ASSESSMENT_ATTEMPTS
CREATE TABLE assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES skill_assessments(id) ON DELETE CASCADE,
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  score_percentage INTEGER NOT NULL CHECK (score_percentage BETWEEN 0 AND 100),
  passed BOOLEAN NOT NULL,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. BADGES (Earned Skill & Trust badges)
CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  label_en TEXT NOT NULL,
  label_hi TEXT,
  label_mr TEXT,
  tier assessment_tier NOT NULL DEFAULT 'level_1',
  issued_by TEXT NOT NULL DEFAULT 'KAAM-SETU Assessment',
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(worker_profile_id, slug)
);

-- 25. WORK_HISTORY (Confirmed employment record for verifiable certificates & loans)
CREATE TABLE work_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  customer_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  application_id UUID REFERENCES applications(id) ON DELETE SET NULL,
  job_title TEXT NOT NULL,
  employer_name TEXT NOT NULL,
  city TEXT NOT NULL,
  area TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  duration_days INTEGER NOT NULL DEFAULT 1,
  wage_paid_inr INTEGER,
  is_platform_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
  certificate_code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_work_history_worker ON work_history(worker_profile_id, start_date DESC);

-- 26. QR_SCANS (Analytics & live card authenticity log)
CREATE TABLE qr_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  scanner_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  scan_context TEXT NOT NULL DEFAULT 'profile_qr',
  city_hint TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_qr_scans_worker ON qr_scans(worker_profile_id, created_at DESC);

-- 27. PROFILE_VIEWS
CREATE TABLE profile_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_profile_id UUID NOT NULL REFERENCES worker_profiles(id) ON DELETE CASCADE,
  viewer_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  source TEXT NOT NULL DEFAULT 'search',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profile_views_worker ON profile_views(worker_profile_id, created_at DESC);

-- 28. AUDIT_LOGS (Security, DPDP data requests, admin moderation trail)
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_user_id, created_at DESC);

-- Triggers for updated_at
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_worker_profiles_updated_at BEFORE UPDATE ON worker_profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_customer_profiles_updated_at BEFORE UPDATE ON customer_profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_portfolio_projects_updated_at BEFORE UPDATE ON portfolio_projects FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_jobs_updated_at BEFORE UPDATE ON jobs FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_applications_updated_at BEFORE UPDATE ON applications FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_direct_requests_updated_at BEFORE UPDATE ON direct_requests FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_verifications_updated_at BEFORE UPDATE ON verifications FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_reports_updated_at BEFORE UPDATE ON reports FOR EACH ROW EXECUTE FUNCTION set_updated_at();
