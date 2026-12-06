-- ==============================================================================
-- KAAM-SETU Migration 0001: Extensions & Enum Types
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- User & account roles
CREATE TYPE user_role AS ENUM ('worker', 'customer', 'contractor', 'admin');

-- Supported UI & spoken languages (extensible)
CREATE TYPE language_code AS ENUM ('en', 'hi', 'mr', 'ta', 'te', 'kn', 'bn', 'gu');

-- Worker availability
CREATE TYPE availability_status AS ENUM ('available_now', 'available_from_date', 'busy');

-- Preferred work engagement model
CREATE TYPE work_type AS ENUM ('daily_wage', 'contract', 'per_project', 'long_term');

-- Wage unit
CREATE TYPE wage_unit AS ENUM ('per_day', 'per_hour', 'per_project', 'per_month');

-- Trust & verification tiers
CREATE TYPE verification_level AS ENUM ('level_0', 'level_1', 'level_2', 'level_3');

-- Verification workflow status
CREATE TYPE verification_status AS ENUM ('pending', 'approved', 'rejected', 'expired');

-- Government ID doc types (minimal retention - masked last 4 only)
CREATE TYPE id_doc_type AS ENUM ('aadhaar_last4', 'pan', 'eshram', 'voter_id', 'driving_license', 'skill_india');

-- Portfolio project evidence badge
CREATE TYPE portfolio_verification_state AS ENUM ('unverified', 'customer_confirmed', 'admin_verified');

-- Media type for portfolio uploads
CREATE TYPE media_kind AS ENUM ('image', 'video');

-- Job lifecycle statuses
CREATE TYPE job_status AS ENUM ('open', 'in_progress', 'completed', 'cancelled', 'expired');

-- Job budget model
CREATE TYPE budget_type AS ENUM ('fixed', 'range', 'per_day');

-- Urgency levels
CREATE TYPE urgency_level AS ENUM ('normal', 'urgent', 'today');

-- Application pipeline statuses
CREATE TYPE application_status AS ENUM (
  'applied',
  'shortlisted',
  'interview_call',
  'hired',
  'completed',
  'rejected',
  'withdrawn'
);

-- Direct hire enquiry statuses
CREATE TYPE direct_request_status AS ENUM ('pending', 'accepted', 'declined', 'completed', 'cancelled');

-- Moderation report reasons & status
CREATE TYPE report_reason AS ENUM (
  'fake_profile',
  'stock_or_stolen_photos',
  'misconduct',
  'non_payment',
  'harassment',
  'unsafe_site',
  'spam'
);
CREATE TYPE report_status AS ENUM ('open', 'under_review', 'resolved', 'dismissed');

-- Notification categories
CREATE TYPE notification_type AS ENUM (
  'job_match',
  'application_update',
  'direct_request',
  'message_received',
  'review_received',
  'verification_update',
  'badge_earned',
  'system_alert'
);

-- Assessment difficulty
CREATE TYPE assessment_tier AS ENUM ('level_1', 'level_2', 'level_3');
