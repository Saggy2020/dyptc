import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ projectId: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { projectId } = await context.params;
  const store = getDemoStore();
  const worker = getOrCreateWorkerForSession(session);

  const idx = store.projects.findIndex(
    (p) => p.id === projectId && p.worker_profile_id === worker.id
  );
  if (idx < 0) {
    return NextResponse.json({ error: 'Project not found or unauthorized' }, { status: 404 });
  }

  store.projects.splice(idx, 1);
  return NextResponse.json({ ok: true });
}
