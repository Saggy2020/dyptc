import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { getDemoStore } from '@/lib/store/demo-store';

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin verifier access required' }, { status: 403 });
  }

  const store = getDemoStore();
  return NextResponse.json({
    metrics: {
      totalWorkers: store.workers.length,
      totalCustomers: store.customers.filter((c) => c.role !== 'admin').length,
      totalJobs: store.jobs.length,
      pendingVerifications: store.verifications.filter((v) => v.status === 'pending').length,
      openReports: store.reports.filter((r) => r.status === 'open' || r.status === 'under_review')
        .length,
      suspendedUsers: store.suspendedUserIds.length,
    },
    verifications: store.verifications,
    pendingProjects: store.projects.filter((p) => p.verification_state !== 'admin_verified'),
    reports: store.reports,
    auditLogs: store.auditLogs,
  });
}
