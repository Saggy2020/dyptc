'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Briefcase,
  CheckCircle2,
  Eye,
  Heart,
  ImagePlus,
  IndianRupee,
  MessageSquare,
  Plus,
  QrCode,
  TrendingUp,
  UserCog,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { BharosaScoreBadge, WorkerIdBadge } from '@/components/kaamsetu/trust-badges';
import { formatINR } from '@/lib/utils';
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

  // Quick add self-reported earning
  const [earnTitle, setEarnTitle] = useState('');
  const [earnClient, setEarnClient] = useState('');
  const [earnAmount, setEarnAmount] = useState('');
  const [savingEarn, setSavingEarn] = useState(false);

  async function toggleAvailability(nextAvail: AvailabilityStatus) {
    if (!worker) return;
    setWorker({ ...worker, availability: nextAvail });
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

  // ========================== WORKER DASHBOARD ==========================
  if (session.role === 'worker' && worker) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
                {worker.full_name} — Worker Dashboard
              </h1>
              <WorkerIdBadge workerId={worker.worker_id} />
              <BharosaScoreBadge score={worker.bharosa_score} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {worker.occupation_en} • {worker.area}, {worker.city}
            </p>
          </div>

          {/* Instant Availability Toggle */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border bg-card p-1.5">
            {(['available_now', 'available_from_date', 'busy'] as AvailabilityStatus[]).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => toggleAvailability(st)}
                  className={`min-h-[38px] rounded-xl px-3 text-xs font-bold transition-colors ${
                    worker.availability === st
                      ? st === 'available_now'
                        ? 'bg-emerald-700 text-white'
                        : st === 'available_from_date'
                        ? 'bg-amber-600 text-white'
                        : 'bg-secondary text-white'
                      : 'hover:bg-muted'
                  }`}
                >
                  {st === 'available_now'
                    ? 'Available Now'
                    : st === 'available_from_date'
                    ? 'Available Soon'
                    : 'Busy'}
                </button>
              )
            )}
          </div>
        </div>

        {/* Metrics & Quick Actions */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                <span>Profile Completeness</span>
                <TrendingUp className="h-4 w-4 text-primary" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-secondary">
                {worker.profile_completeness}%
              </div>
              <Progress value={worker.profile_completeness} className="mt-2 h-2" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                <span>Profile Views & QR Scans</span>
                <Eye className="h-4 w-4 text-navy-700" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-secondary">
                {analytics.profileViews}{' '}
                <span className="text-sm font-semibold text-saffron-700">
                  ({analytics.qrScans} QR scans)
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                <span>Active Applications</span>
                <Briefcase className="h-4 w-4 text-emerald-700" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-secondary">{apps.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                <span>Tracked Earnings</span>
                <IndianRupee className="h-4 w-4 text-emerald-700" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-emerald-700">
                {formatINR(totalEarned)}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/onboarding/profile">
              <UserCog className="h-4 w-4" />
              Edit Profile
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/portfolio">
              <ImagePlus className="h-4 w-4" />
              Portfolio ({worker.portfolio_count})
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href={`/worker/${worker.worker_id}`}>
              <QrCode className="h-4 w-4" />
              QR & PDF ID Card
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/onboarding/voice">Voice Profile</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/assessments">Skill Quiz & Badges</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/verify">Verify ID (L2/L3)</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/work-history">Work Certificates (PDF)</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/safety">Safety & Fair Wages</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/reviews">Confirm & Reviews</Link>
          </Button>
          <Button asChild>
            <Link href="/jobs">Browse All Jobs</Link>
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Applications + Direct Enquiries */}
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle>My Job Applications ({apps.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {apps.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    You have not applied to any jobs yet. Browse the Job Feed to apply in 1 tap.
                  </p>
                ) : (
                  apps.map(({ app, jobTitle, jobCity }) => (
                    <div key={app.id} className="rounded-xl border p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/jobs/${app.job_id}`}
                          className="font-bold text-secondary hover:text-primary"
                        >
                          {jobTitle}
                        </Link>
                        <Badge variant={app.status === 'hired' ? 'verified' : 'saffron'}>
                          {app.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                          {jobCity} • Proposed{' '}
                          {app.proposed_rate_inr ? formatINR(app.proposed_rate_inr) : 'Standard'}
                        </span>
                        <Button asChild size="sm" variant="ghost">
                          <Link href={`/chat?applicationId=${app.id}`}>
                            <MessageSquare className="h-3.5 w-3.5" />
                            Chat
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Direct Hire Enquiries ({requests.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {requests.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No direct enquiries yet.</p>
                ) : (
                  requests.map((dr) => (
                    <div key={dr.id} className="rounded-xl border p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-secondary">{dr.title}</div>
                        <Badge variant={dr.status === 'accepted' ? 'verified' : 'outline'}>
                          {dr.status.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        From {dr.customer_name} • {dr.area}, {dr.city}{' '}
                        {dr.proposed_budget_inr ? `• ${formatINR(dr.proposed_budget_inr)}` : ''}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {dr.status === 'pending' && (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="success"
                              onClick={() => updateDirectReq(dr.id, 'accepted')}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Accept
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => updateDirectReq(dr.id, 'declined')}
                            >
                              Decline
                            </Button>
                          </>
                        )}
                        <Button asChild size="sm" variant="secondary">
                          <Link href={`/chat?directRequestId=${dr.id}`}>
                            <MessageSquare className="h-3.5 w-3.5" />
                            Chat
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: Job Recommendations + Earnings Tracker */}
          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle>Recommended Jobs for You</CardTitle>
                <CardDescription>Matched to {worker.occupation_en} near {worker.city}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {recommendedJobs.slice(0, 4).map((job) => (
                  <Link
                    key={job.id}
                    href={`/jobs/${job.id}`}
                    className="block rounded-xl border p-3 hover:border-primary"
                  >
                    <div className="font-bold text-secondary">{job.title}</div>
                    <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                      <span>
                        {job.area}, {job.city}
                      </span>
                      <span className="font-bold text-emerald-700">
                        {formatINR(job.budget_min_inr)}
                      </span>
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Earnings Tracker</CardTitle>
                <CardDescription>Platform-confirmed + self-reported work log</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <form onSubmit={addEarning} className="space-y-2 rounded-xl border bg-muted/40 p-3">
                  <Input
                    value={earnTitle}
                    onChange={(e) => setEarnTitle(e.target.value)}
                    placeholder="Work completed (e.g. Fan install)"
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      value={earnClient}
                      onChange={(e) => setEarnClient(e.target.value)}
                      placeholder="Client name"
                      required
                    />
                    <Input
                      type="number"
                      value={earnAmount}
                      onChange={(e) => setEarnAmount(e.target.value)}
                      placeholder="₹ Amount"
                      required
                    />
                  </div>
                  <Button type="submit" size="sm" className="w-full" disabled={savingEarn}>
                    <Plus className="h-3.5 w-3.5" />
                    Log Earning
                  </Button>
                </form>

                {earnings.map((e) => (
                  <div key={e.id} className="flex items-center justify-between border-b pb-2 text-xs">
                    <div>
                      <div className="font-bold text-secondary">{e.title}</div>
                      <div className="text-muted-foreground">
                        {e.client_name} • {e.date} ({e.source.replace('_', ' ')})
                      </div>
                    </div>
                    <div className="font-extrabold text-emerald-700">{formatINR(e.amount_inr)}</div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // ==================== CUSTOMER / CONTRACTOR DASHBOARD ====================
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
            {session.fullName} — {session.role === 'contractor' ? 'Contractor' : 'Customer'} Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage posted jobs, shortlist applicants, coordinate site hires, and track spend.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/team-builder">AI Team Builder</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/reviews">Confirm & Review</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/discover">Find Workers</Link>
          </Button>
          <Button asChild>
            <Link href="/jobs/new">
              <Plus className="h-4 w-4" />
              Post New Job
            </Link>
          </Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <div className="text-xs font-bold text-muted-foreground">Posted Jobs</div>
            <div className="mt-1 text-2xl font-extrabold text-secondary">{postedJobs.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="text-xs font-bold text-muted-foreground">Total Applicants</div>
            <div className="mt-1 text-2xl font-extrabold text-primary">{apps.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="text-xs font-bold text-muted-foreground">Saved Workers</div>
            <div className="mt-1 text-2xl font-extrabold text-secondary">{savedWorkers.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="text-xs font-bold text-muted-foreground">Committed Spend</div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-700">
              {formatINR(customerCommittedSpend)}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Posted Jobs + Applicants */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Your Posted Jobs & Crew Headcount</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {postedJobs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No jobs posted yet.</p>
              ) : (
                postedJobs.map((j) => (
                  <div key={j.id} className="rounded-xl border p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        href={`/jobs/${j.id}`}
                        className="font-bold text-secondary hover:text-primary"
                      >
                        {j.title}
                      </Link>
                      <Badge variant={j.status === 'open' ? 'verified' : 'saffron'}>
                        {j.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        <Users className="mr-1 inline h-3.5 w-3.5" />
                        {j.workers_hired}/{j.workers_needed} hired • {j.applications_count} applicants
                      </span>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/jobs/${j.id}`}>Manage Applicants</Link>
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Applicant Pipeline Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {apps.length === 0 ? (
                <p className="text-sm text-muted-foreground">No applicants awaiting review.</p>
              ) : (
                apps.map(({ app, jobTitle }) => (
                  <div key={app.id} className="rounded-xl border p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <Link
                          href={`/worker/${app.worker_id_code}`}
                          className="font-bold text-secondary hover:text-primary"
                        >
                          {app.worker_name}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                          {jobTitle} • Bharosa {app.worker_bharosa_score}/100
                        </div>
                      </div>
                      <Badge variant="saffron">{app.status.replace('_', ' ')}</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => updateAppStage(app.id, 'shortlisted')}
                      >
                        Shortlist
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="success"
                        onClick={() => updateAppStage(app.id, 'hired')}
                      >
                        Hire
                      </Button>
                      <Button asChild size="sm" variant="secondary">
                        <Link href={`/chat?applicationId=${app.id}`}>
                          <MessageSquare className="h-3.5 w-3.5" />
                          Chat
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Saved Workers & Direct Enquiries */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-red-500" />
                Saved / Shortlisted Workers ({savedWorkers.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {savedWorkers.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Heart any worker in Discover to keep them shortlisted here.
                </p>
              ) : (
                savedWorkers.map((w) => (
                  <Link
                    key={w.id}
                    href={`/worker/${w.worker_id}`}
                    className="flex items-center justify-between rounded-xl border p-3 hover:border-primary"
                  >
                    <div>
                      <div className="font-bold text-secondary">{w.full_name}</div>
                      <div className="text-xs text-muted-foreground">
                        {w.occupation_en} • {w.area}, {w.city}
                      </div>
                    </div>
                    <BharosaScoreBadge score={w.bharosa_score} />
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Direct Hire Enquiries Sent ({requests.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {requests.length === 0 ? (
                <p className="text-sm text-muted-foreground">No direct requests sent yet.</p>
              ) : (
                requests.map((dr) => (
                  <div key={dr.id} className="rounded-xl border p-3 text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-bold text-secondary">
                      <span>{dr.worker_name}</span>
                      <Badge variant="outline">{dr.status}</Badge>
                    </div>
                    <p className="text-muted-foreground">{dr.title}</p>
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/chat?directRequestId=${dr.id}`}>Open Chat</Link>
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
