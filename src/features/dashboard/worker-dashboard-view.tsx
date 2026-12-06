'use client';

import Link from 'next/link';
import {
  Briefcase,
  CheckCircle2,
  Eye,
  ImagePlus,
  IndianRupee,
  MessageSquare,
  Plus,
  QrCode,
  TrendingUp,
  UserCog,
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
  AvailabilityStatus,
  DirectRequestSeed,
  DirectRequestStatus,
  EarningsEntrySeed,
  JobSeed,
  WorkerSeed,
} from '@/types/domain';

interface WorkerDashboardViewProps {
  worker: WorkerSeed;
  recommendedJobs: JobSeed[];
  apps: Array<{ app: ApplicationSeed; jobTitle: string; jobCity: string }>;
  requests: DirectRequestSeed[];
  earnings: EarningsEntrySeed[];
  totalEarned: number;
  analytics: { profileViews: number; qrScans: number };
  earnTitle: string;
  earnClient: string;
  earnAmount: string;
  savingEarn: boolean;
  onEarnTitleChange: (v: string) => void;
  onEarnClientChange: (v: string) => void;
  onEarnAmountChange: (v: string) => void;
  onAddEarning: (e: React.FormEvent) => void;
  onToggleAvailability: (next: AvailabilityStatus) => void;
  onUpdateDirectReq: (reqId: string, status: DirectRequestStatus) => void;
}

export function WorkerDashboardView(props: WorkerDashboardViewProps) {
  const { worker, apps, requests, recommendedJobs, earnings, analytics, totalEarned } = props;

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

        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border bg-card p-1.5">
          {(['available_now', 'available_from_date', 'busy'] as AvailabilityStatus[]).map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={worker.availability === st}
              onClick={() => props.onToggleAvailability(st)}
              className={`min-h-[38px] rounded-xl px-3 text-xs font-bold transition-colors ${
                worker.availability === st
                  ? st === 'available_now'
                    ? 'bg-emerald-700 text-white'
                    : st === 'available_from_date'
                    ? 'bg-amber-700 text-white'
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
          ))}
        </div>
      </div>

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
            <Progress
              value={worker.profile_completeness}
              aria-label="Profile completeness"
              className="mt-2 h-2"
            />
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
                  <div key={dr.id} className="space-y-2 rounded-xl border p-3.5">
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
                            onClick={() => props.onUpdateDirectReq(dr.id, 'accepted')}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Accept
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => props.onUpdateDirectReq(dr.id, 'declined')}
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

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Recommended Jobs for You</CardTitle>
              <CardDescription>
                Matched to {worker.occupation_en} near {worker.city}
              </CardDescription>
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
              <form
                onSubmit={props.onAddEarning}
                className="space-y-2 rounded-xl border bg-muted/40 p-3"
              >
                <Input
                  value={props.earnTitle}
                  onChange={(e) => props.onEarnTitleChange(e.target.value)}
                  aria-label="Completed work description"
                  placeholder="Work completed (e.g. Fan install)"
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={props.earnClient}
                    onChange={(e) => props.onEarnClientChange(e.target.value)}
                    aria-label="Client name"
                    placeholder="Client name"
                    required
                  />
                  <Input
                    type="number"
                    value={props.earnAmount}
                    onChange={(e) => props.onEarnAmountChange(e.target.value)}
                    aria-label="Amount in Rupees"
                    placeholder="₹ Amount"
                    required
                  />
                </div>
                <Button type="submit" size="sm" className="w-full" disabled={props.savingEarn}>
                  <Plus className="h-3.5 w-3.5" />
                  Log Earning
                </Button>
              </form>

              {earnings.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between border-b pb-2 text-xs"
                >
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
