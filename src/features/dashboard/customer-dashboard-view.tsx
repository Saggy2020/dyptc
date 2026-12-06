'use client';

import Link from 'next/link';
import { Heart, MessageSquare, Plus, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BharosaScoreBadge } from '@/components/kaamsetu/trust-badges';
import { formatINR } from '@/lib/utils';
import type {
  ApplicationSeed,
  ApplicationStatus,
  DirectRequestSeed,
  JobSeed,
  SessionUser,
  WorkerSeed,
} from '@/types/domain';

interface CustomerDashboardViewProps {
  session: SessionUser;
  postedJobs: JobSeed[];
  apps: Array<{ app: ApplicationSeed; jobTitle: string; jobCity: string }>;
  requests: DirectRequestSeed[];
  savedWorkers: WorkerSeed[];
  customerCommittedSpend: number;
  onUpdateAppStage: (appId: string, status: ApplicationStatus) => void;
}

export function CustomerDashboardView({
  session,
  postedJobs,
  apps,
  requests,
  savedWorkers,
  customerCommittedSpend,
  onUpdateAppStage,
}: CustomerDashboardViewProps) {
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
                  <div key={j.id} className="space-y-2 rounded-xl border p-4">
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
                        <Users className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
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
                  <div key={app.id} className="space-y-2 rounded-xl border p-3.5">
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
                        onClick={() => onUpdateAppStage(app.id, 'shortlisted')}
                      >
                        Shortlist
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="success"
                        onClick={() => onUpdateAppStage(app.id, 'hired')}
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

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-red-500" aria-hidden="true" />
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
                  <div key={dr.id} className="space-y-1.5 rounded-xl border p-3 text-xs">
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
