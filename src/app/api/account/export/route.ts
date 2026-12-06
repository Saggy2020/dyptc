import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

/**
 * DPDP Act (India) Right to Access & Data Portability export endpoint.
 */
export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const store = getDemoStore();
  const worker = session.role === 'worker' ? getOrCreateWorkerForSession(session) : null;

  const exportBundle = {
    exportedAt: new Date().toISOString(),
    dpdpNotice: 'Personal data export under India Digital Personal Data Protection Act',
    account: session,
    workerProfile: worker,
    portfolioProjects: worker
      ? store.projects.filter((p) => p.worker_profile_id === worker.id)
      : [],
    workHistory: worker
      ? store.workHistory.filter((h) => h.worker_profile_id === worker.id)
      : [],
    notifications: store.notifications.filter((n) => n.user_id === session.id),
  };

  return new NextResponse(JSON.stringify(exportBundle, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="kaam-setu-data-${session.id}.json"`,
    },
  });
}
