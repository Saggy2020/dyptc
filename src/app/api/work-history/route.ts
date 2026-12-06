import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

export async function GET(req: NextRequest) {
  const workerIdParam = req.nextUrl.searchParams.get('workerId');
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
    return NextResponse.json({ worker, history });
  }

  const session = await getCurrentSession();
  if (!session || session.role !== 'worker') {
    return NextResponse.json({ history: [] });
  }

  const worker = getOrCreateWorkerForSession(session);
  const history = store.workHistory.filter((h) => h.worker_profile_id === worker.id);
  return NextResponse.json({ worker, history });
}
