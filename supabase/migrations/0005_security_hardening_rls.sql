-- ==============================================================================
-- KAAM-SETU Migration 0005: Hardened Storage RLS, DPDP Erasure & Safe Public View
-- Complements 0003_rls_and_storage.sql with bucket-level owner restrictions,
-- consent-aware directory view, and DPDP Right-to-Erasure RPC.
-- ==============================================================================

-- 1. Restrict private ID document objects strictly to the owning worker or admin
CREATE POLICY "Owner and admin read id docs objects" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'id-docs'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR is_admin())
  );

CREATE POLICY "Owner deletes own storage objects" ON storage.objects
  FOR DELETE USING (
    owner = auth.uid() OR is_admin()
  );

-- 2. Consent-gated directory view: omits private phone/coords unless explicitly consented
CREATE OR REPLACE VIEW public_worker_directory AS
SELECT
  id,
  worker_id,
  occupation_id,
  skills_summary,
  years_experience,
  city,
  area,
  pincode,
  CASE WHEN show_exact_location THEN latitude ELSE NULL END AS latitude,
  CASE WHEN show_exact_location THEN longitude ELSE NULL END AS longitude,
  service_radius_km,
  availability,
  available_from_date,
  expected_wage_min,
  expected_wage_max,
  wage_unit,
  verification_level,
  bharosa_score,
  avg_rating,
  total_reviews,
  completed_jobs_count,
  profile_completeness,
  updated_at
FROM worker_profiles
WHERE is_suspended = FALSE;

-- 3. DPDP Right-to-Erasure stored procedure for authenticated user deletion
CREATE OR REPLACE FUNCTION request_account_erasure()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  target_user UUID := current_app_user_id();
  target_worker UUID;
BEGIN
  IF target_user IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id INTO target_worker FROM worker_profiles WHERE user_id = target_user;

  IF target_worker IS NOT NULL THEN
    DELETE FROM portfolio_projects WHERE worker_profile_id = target_worker;
    DELETE FROM id_documents WHERE worker_profile_id = target_worker;
    DELETE FROM verifications WHERE worker_profile_id = target_worker;
    DELETE FROM endorsements WHERE from_worker_id = target_worker OR to_worker_id = target_worker;
    DELETE FROM worker_profiles WHERE id = target_worker;
  END IF;

  DELETE FROM notifications WHERE user_id = target_user;
  DELETE FROM saved_workers WHERE customer_user_id = target_user;
  DELETE FROM messages WHERE sender_user_id = target_user OR recipient_user_id = target_user;
  DELETE FROM users WHERE id = target_user;
END;
$$;
