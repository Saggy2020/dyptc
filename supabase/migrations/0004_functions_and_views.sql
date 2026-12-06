-- ==============================================================================
-- KAAM-SETU Migration 0004: Helper SQL Functions & Public Views
-- ==============================================================================

-- Pure SQL Haversine distance in kilometers (no PostGIS dependency required)
CREATE OR REPLACE FUNCTION haversine_km(
  lat1 DOUBLE PRECISION,
  lon1 DOUBLE PRECISION,
  lat2 DOUBLE PRECISION,
  lon2 DOUBLE PRECISION
) RETURNS DOUBLE PRECISION AS $$
DECLARE
  r DOUBLE PRECISION := 6371.0;
  dlat DOUBLE PRECISION;
  dlon DOUBLE PRECISION;
  a DOUBLE PRECISION;
BEGIN
  IF lat1 IS NULL OR lon1 IS NULL OR lat2 IS NULL OR lon2 IS NULL THEN
    RETURN NULL;
  END IF;
  dlat := RADIANS(lat2 - lat1);
  dlon := RADIANS(lon2 - lon1);
  a := POWER(SIN(dlat / 2), 2)
       + COS(RADIANS(lat1)) * COS(RADIANS(lat2)) * POWER(SIN(dlon / 2), 2);
  RETURN ROUND((2 * r * ASIN(SQRT(LEAST(1.0, a))))::NUMERIC, 2)::DOUBLE PRECISION;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Generate unique Worker ID format: KS-<STATE>-<YY>-<6CHAR>
CREATE OR REPLACE FUNCTION generate_worker_id(p_state_code TEXT DEFAULT 'MH')
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code TEXT := '';
  yy TEXT := TO_CHAR(NOW(), 'YY');
  st TEXT := UPPER(SUBSTRING(COALESCE(p_state_code, 'MH') FROM 1 FOR 2));
  i INTEGER;
  candidate TEXT;
BEGIN
  LOOP
    code := '';
    FOR i IN 1..6 LOOP
      code := code || SUBSTRING(chars FROM (FLOOR(RANDOM() * LENGTH(chars))::INT + 1) FOR 1);
    END LOOP;
    candidate := 'KS-' || st || '-' || yy || '-' || code;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM worker_profiles WHERE worker_id = candidate);
  END LOOP;
  RETURN candidate;
END;
$$ LANGUAGE plpgsql VOLATILE;

-- Public privacy-safe worker profile card view (never leaks phone when show_phone_public=false)
CREATE OR REPLACE VIEW public_worker_cards AS
SELECT
  wp.id,
  wp.worker_id,
  u.full_name,
  u.avatar_url,
  CASE WHEN wp.show_phone_public THEN u.phone ELSE NULL END AS public_phone,
  o.slug AS occupation_slug,
  o.name_en AS occupation_en,
  o.name_hi AS occupation_hi,
  o.name_mr AS occupation_mr,
  wp.custom_occupation,
  wp.years_experience,
  wp.languages_spoken,
  wp.state_code,
  wp.city,
  wp.area,
  wp.pincode,
  CASE WHEN wp.show_exact_location THEN wp.latitude ELSE ROUND(wp.latitude::NUMERIC, 2)::DOUBLE PRECISION END AS approx_lat,
  CASE WHEN wp.show_exact_location THEN wp.longitude ELSE ROUND(wp.longitude::NUMERIC, 2)::DOUBLE PRECISION END AS approx_lng,
  wp.service_radius_km,
  wp.availability,
  wp.preferred_work_types,
  wp.expected_wage_min,
  wp.expected_wage_max,
  wp.wage_unit,
  wp.has_own_tools,
  wp.has_own_transport,
  wp.verification_level,
  wp.bharosa_score,
  wp.rating_avg,
  wp.reviews_count,
  wp.jobs_completed_count,
  wp.portfolio_count,
  wp.profile_completeness,
  u.is_suspended,
  u.last_active_at
FROM worker_profiles wp
JOIN users u ON u.id = wp.user_id
LEFT JOIN occupations o ON o.id = wp.occupation_id
WHERE u.is_active = TRUE;

-- Aggregate platform impact stats view (for Impact & Transparency dashboard)
CREATE OR REPLACE VIEW platform_impact_stats AS
SELECT
  (SELECT COUNT(*) FROM worker_profiles) AS total_workers,
  (SELECT COUNT(*) FROM worker_profiles WHERE verification_level IN ('level_2', 'level_3')) AS verified_workers,
  (SELECT COUNT(*) FROM jobs) AS total_jobs_posted,
  (SELECT COUNT(*) FROM jobs WHERE status IN ('in_progress', 'completed')) AS jobs_filled,
  (SELECT COUNT(DISTINCT city) FROM worker_profiles) AS cities_covered,
  (SELECT COUNT(DISTINCT occupation_id) FROM worker_profiles WHERE occupation_id IS NOT NULL) AS trades_covered,
  (SELECT COALESCE(ROUND(AVG(bharosa_score)::NUMERIC, 1), 0) FROM worker_profiles) AS avg_bharosa_score;
