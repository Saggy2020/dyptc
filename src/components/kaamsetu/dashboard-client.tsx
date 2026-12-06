'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { CustomerDashboardView } from '@/features/dashboard/customer-dashboard-view';
import { WorkerDashboardView } from '@/features/dashboard/worker-dashboard-view';
import type {
  ApplicationSeed,
  ApplicationStatus,
  AvailabilityStatus,
  DirectRequestSeed,
  DirectRequestStatus,
  EarningsEntrySeed,
  JobSeed,
  SessionUser,
  WorkerSeed,
} from '@/types/domain';

interface DashboardClientProps {
  session: SessionUser;
  worker: WorkerSeed | null;
  recommendedJobs: JobSeed[];
  postedJobs: JobSeed[];
  applications: Array<{ app: ApplicationSeed; jobTitle: string; jobCity: string }>;
  directRequests: DirectRequestSeed[];
  savedWorkers: WorkerSeed[];
  earnings: EarningsEntrySeed[];
  analytics: { profileViews: number; qrScans: number };
}

export function DashboardClient({
  session,
  worker: initialWorker,
  recommendedJobs,
  postedJobs,
  applications: initialApps,
  directRequests: initialRequests,
  savedWorkers,
  earnings: initialEarnings,
  analytics,
}: DashboardClientProps) {
  const router = useRouter();
  const [worker, setWorker] = useState(initialWorker);
  const [apps, setApps] = useState(initialApps);
  const [requests, setRequests] = useState(initialRequests);
  const [earnings, setEarnings] = useState(initialEarnings);

  const [earnTitle, setEarnTitle] = useState('');
  const [earnClient, setEarnClient] = useState('');
  const [earnAmount, setEarnAmount] = useState('');
  const [savingEarn, setSavingEarn] = useState(false);

  async function toggleAvailability(nextAvail: AvailabilityStatus) {
    if (!worker) return;
    setWorker({ ...worker, availability: nextAvail });
    try {
      await fetch('/api/workers/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: worker.full_name,
          avatar_url: worker.avatar_url,
          occupation_slug: worker.occupation_slug,
          skills: worker.skills,
          specialisations: worker.specialisations,
          years_experience: worker.years_experience,
          languages_spoken: worker.languages_spoken,
          city: worker.city,
          area: worker.area,
          pincode: worker.pincode,
          service_radius_km: worker.service_radius_km,
          availability: nextAvail,
          preferred_work_types: worker.preferred_work_types,
          expected_wage_min: worker.expected_wage_min,
          expected_wage_max: worker.expected_wage_max,
          wage_unit: worker.wage_unit,
          tools_owned: worker.tools_owned,
          has_own_transport: worker.has_own_transport,
          phone: worker.phone,
          show_phone_public: worker.show_phone_public,
          show_exact_location: worker.show_exact_location,
          bio: worker.bio,
        }),
      });
      router.refresh();
    } catch {
      // Keep local selection gracefully when offline
    }
  }

  async function updateDirectReq(reqId: string, status: DirectRequestStatus) {
    const res = await fetch(`/api/direct-requests/${reqId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setRequests((prev) => prev.map((r) => (r.id === reqId ? data.request : r)));
    }
  }

  async function updateAppStage(appId: string, status: ApplicationStatus) {
    const res = await fetch(`/api/applications/${appId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setApps((prev) =>
        prev.map((row) => (row.app.id === appId ? { ...row, app: data.application } : row))
      );
      router.refresh();
    }
  }

  async function addEarning(e: React.FormEvent) {
    e.preventDefault();
    setSavingEarn(true);
    try {
      const res = await fetch('/api/earnings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: earnTitle,
          client_name: earnClient,
          amount_inr: Number(earnAmount),
          date: new Date().toISOString().slice(0, 10),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setEarnings([data.entry, ...earnings]);
        setEarnTitle('');
        setEarnClient('');
        setEarnAmount('');
      }
    } finally {
      setSavingEarn(false);
    }
  }

  const totalEarned = earnings.reduce((acc, e) => acc + e.amount_inr, 0);
  const customerCommittedSpend =
    postedJobs.reduce((acc, j) => acc + j.budget_min_inr * Math.max(1, j.workers_hired), 0) +
    requests
      .filter((r) => r.status === 'accepted' || r.status === 'completed')
      .reduce((acc, r) => acc + (r.proposed_budget_inr ?? 0), 0);

  return (
    <ErrorBoundary title="Dashboard View Unavailable">
      {session.role === 'worker' && worker ? (
        <WorkerDashboardView
          worker={worker}
          recommendedJobs={recommendedJobs}
          apps={apps}
          requests={requests}
          earnings={earnings}
          totalEarned={totalEarned}
          analytics={analytics}
          earnTitle={earnTitle}
          earnClient={earnClient}
          earnAmount={earnAmount}
          savingEarn={savingEarn}
          onEarnTitleChange={setEarnTitle}
          onEarnClientChange={setEarnClient}
          onEarnAmountChange={setEarnAmount}
          onAddEarning={addEarning}
          onToggleAvailability={toggleAvailability}
          onUpdateDirectReq={updateDirectReq}
        />
      ) : (
        <CustomerDashboardView
          session={session}
          postedJobs={postedJobs}
          apps={apps}
          requests={requests}
          savedWorkers={savedWorkers}
          customerCommittedSpend={customerCommittedSpend}
          onUpdateAppStage={updateAppStage}
        />
      )}
    </ErrorBoundary>
  );
}
