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
    dpdpConsentRecord: {
      consented: session.dpdpConsented ?? true,
      policyUrl: '/privacy',
    },
    account: session,
    workerProfile: worker,
    portfolioProjects: worker
      ? store.projects.filter((p) => p.worker_profile_id === worker.id)
      : [],
    workHistory: worker
      ? store.workHistory.filter((h) => h.worker_profile_id === worker.id)
      : [],
    applications: worker
      ? store.applications.filter((a) => a.worker_profile_id === worker.id)
      : store.applications.filter((a) =>
          store.jobs.some((j) => j.id === a.job_id && j.poster_user_id === session.id)
        ),
    directRequests: store.directRequests.filter(
      (d) => d.customer_user_id === session.id || (worker && d.worker_profile_id === worker.id)
    ),
    earnings: worker ? store.earnings.filter((e) => e.worker_profile_id === worker.id) : [],
    verifications: worker
      ? store.verifications
          .filter((v) => v.worker_profile_id === worker.id)
          .map((v) => ({
            id: v.id,
            doc_type: v.doc_type,
            target_level: v.target_level,
            status: v.status,
            created_at: v.created_at,
          }))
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
