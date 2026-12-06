-- ==============================================================================
-- KAAM-SETU Migration 0003: Row Level Security (RLS) & Storage Buckets
-- Protects PII (phones, exact locations, ID documents) & enforces ownership
-- ==============================================================================

-- Helper functions for RLS
CREATE OR REPLACE FUNCTION current_app_user_id()
RETURNS UUID AS $$
  SELECT id FROM users WHERE auth_user_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM users
    WHERE auth_user_id = auth.uid() AND role = 'admin' AND is_active = TRUE
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE occupations ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE worker_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE worker_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE direct_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE id_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE endorsements ENABLE ROW LEVEL SECURITY;
ALTER TABLE skill_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Public reference tables
CREATE POLICY "Public read occupations" ON occupations FOR SELECT USING (TRUE);
CREATE POLICY "Public read skills" ON skills FOR SELECT USING (TRUE);
CREATE POLICY "Public read assessments" ON skill_assessments FOR SELECT USING (TRUE);

-- Users: users read/edit own record; admins manage all
CREATE POLICY "Users read own profile" ON users
  FOR SELECT USING (auth_user_id = auth.uid() OR is_admin());
CREATE POLICY "Users update own profile" ON users
  FOR UPDATE USING (auth_user_id = auth.uid()) WITH CHECK (auth_user_id = auth.uid());

-- Worker profiles: public discovery read (UI/views gate phone & exact coords), owner edit
CREATE POLICY "Public read worker profiles" ON worker_profiles
  FOR SELECT USING (TRUE);
CREATE POLICY "Worker inserts own profile" ON worker_profiles
  FOR INSERT WITH CHECK (user_id = current_app_user_id());
CREATE POLICY "Worker updates own profile" ON worker_profiles
  FOR UPDATE USING (user_id = current_app_user_id() OR is_admin());

CREATE POLICY "Public read worker skills" ON worker_skills FOR SELECT USING (TRUE);
CREATE POLICY "Worker manages own skills" ON worker_skills
  FOR ALL USING (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
  );

-- Customer profiles
CREATE POLICY "Customer reads own or public business" ON customer_profiles
  FOR SELECT USING (user_id = current_app_user_id() OR is_business = TRUE OR is_admin());
CREATE POLICY "Customer manages own profile" ON customer_profiles
  FOR ALL USING (user_id = current_app_user_id());

-- Portfolio
CREATE POLICY "Public read portfolio projects" ON portfolio_projects FOR SELECT USING (TRUE);
CREATE POLICY "Worker manages own portfolio projects" ON portfolio_projects
  FOR ALL USING (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
    OR is_admin()
  );

CREATE POLICY "Public read portfolio media" ON portfolio_media FOR SELECT USING (TRUE);
CREATE POLICY "Worker manages own portfolio media" ON portfolio_media
  FOR ALL USING (
    project_id IN (
      SELECT pp.id FROM portfolio_projects pp
      JOIN worker_profiles wp ON wp.id = pp.worker_profile_id
      WHERE wp.user_id = current_app_user_id()
    ) OR is_admin()
  );

-- Jobs
CREATE POLICY "Public read open jobs or participant read" ON jobs
  FOR SELECT USING (status = 'open' OR poster_user_id = current_app_user_id() OR is_admin());
CREATE POLICY "Customers and contractors manage own jobs" ON jobs
  FOR ALL USING (poster_user_id = current_app_user_id() OR is_admin());

CREATE POLICY "Public read job skills" ON job_skills FOR SELECT USING (TRUE);
CREATE POLICY "Poster manages job skills" ON job_skills
  FOR ALL USING (job_id IN (SELECT id FROM jobs WHERE poster_user_id = current_app_user_id()));

-- Applications
CREATE POLICY "Application visible to worker and job poster" ON applications
  FOR SELECT USING (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
    OR job_id IN (SELECT id FROM jobs WHERE poster_user_id = current_app_user_id())
    OR is_admin()
  );
CREATE POLICY "Worker creates own application" ON applications
  FOR INSERT WITH CHECK (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
  );
CREATE POLICY "Participant updates application" ON applications
  FOR UPDATE USING (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
    OR job_id IN (SELECT id FROM jobs WHERE poster_user_id = current_app_user_id())
    OR is_admin()
  );

-- Direct Requests
CREATE POLICY "Direct request visible to participants" ON direct_requests
  FOR SELECT USING (
    customer_user_id = current_app_user_id()
    OR worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
    OR is_admin()
  );
CREATE POLICY "Customer creates direct request" ON direct_requests
  FOR INSERT WITH CHECK (customer_user_id = current_app_user_id());
CREATE POLICY "Participants update direct request" ON direct_requests
  FOR UPDATE USING (
    customer_user_id = current_app_user_id()
    OR worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
  );

-- Messages
CREATE POLICY "Messages visible only to sender and recipient" ON messages
  FOR SELECT USING (sender_user_id = current_app_user_id() OR recipient_user_id = current_app_user_id());
CREATE POLICY "Sender creates message" ON messages
  FOR INSERT WITH CHECK (sender_user_id = current_app_user_id());

-- Reviews (Public read; insert only if confirmed completed hire)
CREATE POLICY "Public read reviews" ON reviews FOR SELECT USING (TRUE);
CREATE POLICY "Public read review ratings" ON review_ratings FOR SELECT USING (TRUE);
CREATE POLICY "Customer creates review for confirmed job" ON reviews
  FOR INSERT WITH CHECK (
    reviewer_user_id = current_app_user_id()
    AND (
      (application_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM applications a JOIN jobs j ON j.id = a.job_id
        WHERE a.id = application_id AND j.poster_user_id = current_app_user_id()
          AND a.completed_confirmed_by_customer = TRUE AND a.completed_confirmed_by_worker = TRUE
      ))
      OR
      (direct_request_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM direct_requests dr
        WHERE dr.id = direct_request_id AND dr.customer_user_id = current_app_user_id()
          AND dr.completed_confirmed_by_customer = TRUE AND dr.completed_confirmed_by_worker = TRUE
      ))
    )
  );

-- Verifications & Sensitive ID Docs (Strict: worker + admin only)
CREATE POLICY "Verifications visible to worker and admin" ON verifications
  FOR SELECT USING (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
    OR is_admin()
  );
CREATE POLICY "Worker submits verification" ON verifications
  FOR INSERT WITH CHECK (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
  );
CREATE POLICY "Admin updates verification" ON verifications
  FOR UPDATE USING (is_admin());

CREATE POLICY "ID docs strictly worker and admin" ON id_documents
  FOR SELECT USING (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
    OR is_admin()
  );
CREATE POLICY "Worker inserts own id doc" ON id_documents
  FOR INSERT WITH CHECK (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
  );

-- Reports, Notifications, Saved Workers, Endorsements, Badges, Work History
CREATE POLICY "Reports visible to reporter and admin" ON reports
  FOR SELECT USING (reporter_user_id = current_app_user_id() OR is_admin());
CREATE POLICY "Authenticated user creates report" ON reports
  FOR INSERT WITH CHECK (reporter_user_id = current_app_user_id());
CREATE POLICY "Admin moderates report" ON reports FOR UPDATE USING (is_admin());

CREATE POLICY "Notifications own only" ON notifications
  FOR ALL USING (user_id = current_app_user_id());

CREATE POLICY "Saved workers own only" ON saved_workers
  FOR ALL USING (customer_user_id = current_app_user_id());

CREATE POLICY "Public read endorsements" ON endorsements FOR SELECT USING (TRUE);
CREATE POLICY "Workers create endorsements" ON endorsements
  FOR INSERT WITH CHECK (
    from_worker_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
  );

CREATE POLICY "Assessment attempts own or admin" ON assessment_attempts
  FOR ALL USING (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
    OR is_admin()
  );

CREATE POLICY "Public read badges" ON badges FOR SELECT USING (TRUE);
CREATE POLICY "Public read work history" ON work_history FOR SELECT USING (TRUE);
CREATE POLICY "Public insert qr scan" ON qr_scans FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Worker reads own qr scans" ON qr_scans
  FOR SELECT USING (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
    OR is_admin()
  );
CREATE POLICY "Public insert profile view" ON profile_views FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "Worker reads own profile views" ON profile_views
  FOR SELECT USING (
    worker_profile_id IN (SELECT id FROM worker_profiles WHERE user_id = current_app_user_id())
    OR is_admin()
  );
CREATE POLICY "Admin reads audit logs" ON audit_logs FOR SELECT USING (is_admin());

-- Storage Buckets (run in Supabase SQL editor)
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('avatars', 'avatars', true),
  ('portfolio-media', 'portfolio-media', true),
  ('job-attachments', 'job-attachments', true),
  ('id-docs', 'id-docs', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read public buckets" ON storage.objects
  FOR SELECT USING (bucket_id IN ('avatars', 'portfolio-media', 'job-attachments'));

CREATE POLICY "Authenticated users upload media" ON storage.objects
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');
