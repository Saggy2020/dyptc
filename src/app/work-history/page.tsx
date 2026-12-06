import { redirect } from 'next/navigation';
import { WorkHistoryClient } from '@/components/kaamsetu/work-history-client';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

export default async function WorkHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ workerId?: string }>;
}) {
  const [session, sp] = await Promise.all([getCurrentSession(), searchParams]);
  const store = getDemoStore();

  let worker = sp.workerId
    ? store.workers.find(
        (w) => w.worker_id.toUpperCase() === sp.workerId!.toUpperCase()
      )
    : undefined;

  if (!worker) {
    if (session?.role === 'worker') {
      worker = getOrCreateWorkerForSession(session);
    } else {
      worker = store.workers[0];
    }
  }

  if (!worker) {
    redirect('/discover');
  }

  const history = store.workHistory.filter((h) => h.worker_profile_id === worker.id);

  return <WorkHistoryClient worker={worker} history={history} />;
}
