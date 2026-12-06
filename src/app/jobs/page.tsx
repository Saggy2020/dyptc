import { getCurrentSession } from '@/lib/auth/session';
import { listJobs } from '@/lib/services/jobs-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { JobsFeedClient } from '@/components/kaamsetu/jobs-feed-client';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Local Skilled Trade Jobs & Work Feed',
  description:
    'Browse verified daily-wage, contract, and project work across Pune, Mumbai, Nashik, Delhi, and Bengaluru with fair-wage transparency.',
};

export default async function JobsPage() {
  const session = await getCurrentSession();
  const worker =
    session?.role === 'worker' ? getOrCreateWorkerForSession(session) : null;
  const jobs = listJobs({}, worker);
  const store = getDemoStore();
  const appliedJobIds = worker
    ? store.applications
        .filter((a) => a.worker_profile_id === worker.id)
        .map((a) => a.job_id)
    : [];

  return (
    <JobsFeedClient
      initialJobs={jobs}
      appliedJobIds={appliedJobIds}
      userRole={session?.role ?? null}
    />
  );
}
