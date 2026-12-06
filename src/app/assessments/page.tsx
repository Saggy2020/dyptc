import { ASSESSMENTS_BANK } from '@/data/seed/assessments';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { AssessmentsClient } from '@/components/kaamsetu/assessments-client';

export default async function AssessmentsPage() {
  const session = await getCurrentSession();
  const worker =
    session?.role === 'worker' ? getOrCreateWorkerForSession(session) : null;

  return (
    <AssessmentsClient
      initialBank={ASSESSMENTS_BANK}
      earnedBadges={worker?.badges ?? []}
      isWorker={Boolean(worker)}
    />
  );
}
