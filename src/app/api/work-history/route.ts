import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { enforceRateLimit, getRequestIp } from '@/lib/security/sanitize';
import { canViewWorkerPhone, getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

export async function GET(req: NextRequest) {
  const rl = enforceRateLimit(`work-history:${getRequestIp(req)}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  const workerIdParam = req.nextUrl.searchParams.get('workerId');
  const session = await getCurrentSession();
  const store = getDemoStore();

  if (workerIdParam) {
    const worker = store.workers.find(
      (w) =>
        w.worker_id.toUpperCase() === workerIdParam.toUpperCase() ||
        w.id === workerIdParam
    );
    if (!worker) {
      return NextResponse.json({ error: 'Worker not found' }, { status: 404 });
    }
    const history = store.workHistory.filter((h) => h.worker_profile_id === worker.id);
    const safeWorker = {
      ...worker,
      email: undefined,
      phone: canViewWorkerPhone(worker, session) ? worker.phone : undefined,
    };
    return NextResponse.json({ worker: safeWorker, history });
  }

  if (!session || session.role !== 'worker') {
    return NextResponse.json({ history: [] });
  }

  const worker = getOrCreateWorkerForSession(session);
  const history = store.workHistory.filter((h) => h.worker_profile_id === worker.id);
  return NextResponse.json({ worker, history });
}
