import { redirect } from 'next/navigation';
import { AdminClient } from '@/components/kaamsetu/admin-client';
import { getCurrentSession } from '@/lib/auth/session';
import { getDemoStore } from '@/lib/store/demo-store';

export default async function AdminPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/auth');
  }
  if (session.role !== 'admin') {
    redirect('/dashboard');
  }

  const store = getDemoStore();
  return (
    <AdminClient
      metrics={{
        totalWorkers: store.workers.length,
        totalCustomers: store.customers.filter((c) => c.role !== 'admin').length,
        totalJobs: store.jobs.length,
        pendingVerifications: store.verifications.filter((v) => v.status === 'pending').length,
        openReports: store.reports.filter((r) => r.status === 'open' || r.status === 'under_review')
          .length,
        suspendedUsers: store.suspendedUserIds.length,
      }}
      initialVerifications={store.verifications}
      initialPendingProjects={store.projects.filter(
        (p) => p.verification_state !== 'admin_verified'
      )}
      initialReports={store.reports}
      initialAuditLogs={store.auditLogs}
    />
  );
}
