import { redirect } from 'next/navigation';
import { DashboardClient } from '@/components/kaamsetu/dashboard-client';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

export default async function DashboardPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/auth');
  }
  if (session.role === 'admin') {
    redirect('/admin');
  }

  const store = getDemoStore();

  if (session.role === 'worker') {
    const worker = getOrCreateWorkerForSession(session);
    const recommendedJobs = store.jobs.filter(
      (j) =>
        j.status === 'open' &&
        (j.occupation_slug === worker.occupation_slug ||
          j.city.toLowerCase() === worker.city.toLowerCase())
    );
    const workerApps = store.applications
      .filter((a) => a.worker_profile_id === worker.id)
      .map((app) => {
        const job = store.jobs.find((j) => j.id === app.job_id);
        return {
          app,
          jobTitle: job?.title ?? 'Job Requirement',
          jobCity: job ? `${job.area}, ${job.city}` : '',
        };
      });
    const directRequests = store.directRequests.filter(
      (d) => d.worker_profile_id === worker.id
    );
    const earnings = store.earnings.filter((e) => e.worker_profile_id === worker.id);

    return (
      <DashboardClient
        session={session}
        worker={worker}
        recommendedJobs={recommendedJobs}
        postedJobs={[]}
        applications={workerApps}
        directRequests={directRequests}
        savedWorkers={[]}
        earnings={earnings}
        analytics={{
          profileViews: store.profileViewsCount[worker.id] ?? 24,
          qrScans: store.qrScansCount[worker.id] ?? 0,
        }}
      />
    );
  }

  // Customer / Contractor / Admin view
  const postedJobs = store.jobs.filter((j) => j.poster_user_id === session.id);
  const postedJobIds = new Set(postedJobs.map((j) => j.id));
  const applications = store.applications
    .filter((a) => postedJobIds.has(a.job_id))
    .map((app) => {
      const job = postedJobs.find((j) => j.id === app.job_id);
      return {
        app,
        jobTitle: job?.title ?? 'Job',
        jobCity: job?.city ?? '',
      };
    });
  const directRequests = store.directRequests.filter(
    (d) => d.customer_user_id === session.id
  );
  const savedIds = store.savedWorkers[session.id] ?? [];
  const savedWorkers = store.workers.filter((w) => savedIds.includes(w.id));

  return (
    <DashboardClient
      session={session}
      worker={null}
      recommendedJobs={[]}
      postedJobs={postedJobs}
      applications={applications}
      directRequests={directRequests}
      savedWorkers={savedWorkers}
      earnings={[]}
      analytics={{ profileViews: 0, qrScans: 0 }}
    />
  );
}
