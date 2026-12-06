import { redirect } from 'next/navigation';
import { VerifyClient } from '@/components/kaamsetu/verify-client';
import { getCurrentSession } from '@/lib/auth/session';
import { recalculateWorkerBharosa } from '@/lib/services/trust-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

export default async function VerifyPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/auth?role=worker');
  }
  if (session.role !== 'worker') {
    redirect('/admin');
  }

  const worker = getOrCreateWorkerForSession(session);
  const store = getDemoStore();
  const bharosa = recalculateWorkerBharosa(worker.id);
  const submissions = store.verifications.filter(
    (v) => v.worker_profile_id === worker.id
  );

  return (
    <VerifyClient
      workerLevel={worker.verification_level}
      bharosaScore={bharosa?.score ?? worker.bharosa_score}
      tips={bharosa?.tips ?? []}
      initialSubmissions={submissions}
    />
  );
}
