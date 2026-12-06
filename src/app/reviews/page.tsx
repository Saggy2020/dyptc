import { redirect } from 'next/navigation';
import { ReviewsClient, type CompletionItem } from '@/components/kaamsetu/reviews-client';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

export default async function ReviewsPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/auth');
  }

  const store = getDemoStore();
  const completions: CompletionItem[] = [];

  if (session.role === 'worker') {
    const worker = getOrCreateWorkerForSession(session);
    for (const app of store.applications.filter(
      (a) =>
        a.worker_profile_id === worker.id &&
        (a.status === 'hired' || a.status === 'completed')
    )) {
      const job = store.jobs.find((j) => j.id === app.job_id);
      completions.push({
        kind: 'application',
        id: app.id,
        title: job?.title ?? 'Job',
        workerName: worker.full_name,
        customerName: job?.poster_name ?? 'Customer',
        workerConfirmed: app.completed_confirmed_by_worker,
        customerConfirmed: app.completed_confirmed_by_customer,
        alreadyReviewed: store.reviews.some((r) => r.application_id === app.id),
      });
    }
    const myReviews = store.reviews.filter((r) => r.worker_profile_id === worker.id);
    return <ReviewsClient role={session.role} completions={completions} reviews={myReviews} />;
  }

  // Customer / Contractor view
  const myJobs = store.jobs.filter((j) => j.poster_user_id === session.id);
  const myJobIds = new Set(myJobs.map((j) => j.id));
  for (const app of store.applications.filter(
    (a) =>
      myJobIds.has(a.job_id) && (a.status === 'hired' || a.status === 'completed')
  )) {
    const job = myJobs.find((j) => j.id === app.job_id);
    completions.push({
      kind: 'application',
      id: app.id,
      title: job?.title ?? 'Job',
      workerName: app.worker_name,
      customerName: session.fullName,
      workerConfirmed: app.completed_confirmed_by_worker,
      customerConfirmed: app.completed_confirmed_by_customer,
      alreadyReviewed: store.reviews.some((r) => r.application_id === app.id),
    });
  }

  for (const dr of store.directRequests.filter(
    (d) =>
      d.customer_user_id === session.id &&
      (d.status === 'accepted' || d.status === 'completed')
  )) {
    completions.push({
      kind: 'direct_request',
      id: dr.id,
      title: dr.title,
      workerName: dr.worker_name,
      customerName: session.fullName,
      workerConfirmed: dr.completed_confirmed_by_worker,
      customerConfirmed: dr.completed_confirmed_by_customer,
      alreadyReviewed: store.reviews.some((r) => r.direct_request_id === dr.id),
    });
  }

  return (
    <ReviewsClient
      role={session.role}
      completions={completions}
      reviews={store.reviews.slice(0, 12)}
    />
  );
}
