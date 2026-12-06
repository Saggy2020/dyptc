'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  Star,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { BharosaScoreBadge, WorkerIdBadge } from '@/components/kaamsetu/trust-badges';
import { formatINR } from '@/lib/utils';
import type { ApplicationSeed, ApplicationStatus, JobSeed, JobStatus, UserRole } from '@/types/domain';

interface JobDetailClientProps {
  initialJob: JobSeed;
  initialApplications: ApplicationSeed[];
  userRole: UserRole | null;
  isPoster: boolean;
  myWorkerProfileId?: string;
}

const PIPELINE_STEPS: ApplicationStatus[] = [
  'applied',
  'shortlisted',
  'interview_call',
  'hired',
  'completed',
];

export function JobDetailClient({
  initialJob,
  initialApplications,
  userRole,
  isPoster,
  myWorkerProfileId,
}: JobDetailClientProps) {
  const router = useRouter();
  const [job, setJob] = useState(initialJob);
  const [applications, setApplications] = useState(initialApplications);
  const [note, setNote] = useState('');
  const [rate, setRate] = useState(String(initialJob.budget_min_inr));
  const [busy, setBusy] = useState(false);

  const myApp = myWorkerProfileId
    ? applications.find((a) => a.worker_profile_id === myWorkerProfileId)
    : undefined;

  async function handleJobStatusChange(status: JobStatus) {
    const res = await fetch(`/api/jobs/${job.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setJob(data.job);
      router.refresh();
    }
  }

  async function handleTransitionApp(appId: string, status: ApplicationStatus) {
    setBusy(true);
    try {
      const res = await fetch(`/api/applications/${appId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = await res.json();
        setApplications((prev) =>
          prev.map((a) => (a.id === appId ? data.application : a))
        );
        if (status === 'hired') {
          setJob((j) => ({ ...j, workers_hired: j.workers_hired + 1 }));
        }
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: job.id,
          note: note.trim() || undefined,
          proposedRateInr: Number(rate) || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setApplications([data.application, ...applications]);
        setJob((j) => ({ ...j, applications_count: j.applications_count + 1 }));
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const hirePct = Math.min(100, Math.round((job.workers_hired / Math.max(1, job.workers_needed)) * 100));

  return (
    <div className="space-y-6">
      <Card className="border-2 border-navy-100">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={job.status === 'open' ? 'verified' : 'saffron'}>
                  {job.status.replace('_', ' ').toUpperCase()}
                </Badge>
                <Badge variant="outline">{job.category}</Badge>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold text-secondary">{job.title}</h1>
              <p className="text-sm text-muted-foreground">
                Posted by {job.poster_name} • {job.area}, {job.city} ({job.pincode})
              </p>
            </div>

            <div className="text-right">
              <div className="text-xl font-extrabold text-secondary">
                {formatINR(job.budget_min_inr)}
                {job.budget_max_inr > job.budget_min_inr
                  ? `–${formatINR(job.budget_max_inr)}`
                  : ''}
              </div>
              <div className="text-xs text-muted-foreground">
                {job.budget_type.replace('_', ' ')} • {job.duration_label}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed">{job.description}</p>

          <div className="flex flex-wrap gap-1.5">
            {job.required_skills.map((s) => (
              <Badge key={s} variant="secondary">
                {s}
              </Badge>
            ))}
          </div>

          {/* Multi-Worker Headcount Progress */}
          <div className="rounded-2xl border bg-muted/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-primary" />
                Crew Hiring Progress: {job.workers_hired} / {job.workers_needed} worker(s) hired
              </span>
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" /> Start: {job.start_date}
              </span>
            </div>
            <Progress value={hirePct} className="mt-2" />
          </div>

          {isPoster && (
            <div className="flex flex-wrap items-center gap-2 border-t pt-3">
              <span className="text-xs font-bold text-muted-foreground">Job Status:</span>
              {(['open', 'in_progress', 'completed', 'cancelled'] as JobStatus[]).map((st) => (
                <Button
                  key={st}
                  type="button"
                  size="sm"
                  variant={job.status === st ? 'secondary' : 'outline'}
                  onClick={() => handleJobStatusChange(st)}
                >
                  {st.replace('_', ' ')}
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Worker Apply or Pipeline Status */}
      {userRole === 'worker' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-secondary">
              {myApp ? 'Your Application Pipeline' : 'Apply for this Job'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {myApp ? (
              <div className="space-y-4">
                <div className="grid grid-cols-5 gap-2">
                  {PIPELINE_STEPS.map((step) => {
                    const idxCurrent = PIPELINE_STEPS.indexOf(myApp.status);
                    const idxStep = PIPELINE_STEPS.indexOf(step);
                    const reached = myApp.status !== 'rejected' && idxStep <= idxCurrent;
                    return (
                      <div
                        key={step}
                        className={`rounded-xl border p-2 text-center text-[11px] font-bold ${
                          reached
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'bg-muted/30 text-muted-foreground'
                        }`}
                      >
                        {step.replace('_', ' ')}
                      </div>
                    );
                  })}
                </div>
                <div className="space-y-1 text-xs text-muted-foreground">
                  {myApp.status_timeline.map((ev, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5" />
                      <strong className="uppercase">{ev.status}</strong> —{' '}
                      {new Date(ev.at).toLocaleString()} {ev.note ? `(${ev.note})` : ''}
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button asChild variant="secondary">
                    <Link href={`/chat?applicationId=${myApp.id}`}>
                      <MessageSquare className="h-4 w-4" />
                      Chat with {job.poster_name}
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleApply} className="grid gap-3 sm:grid-cols-3">
                <Input
                  type="number"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  placeholder="Proposed ₹ rate"
                  required
                />
                <Input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional note (availability, tools)"
                />
                <Button type="submit" disabled={busy || job.status !== 'open'}>
                  <CheckCircle2 className="h-4 w-4" />
                  Apply Now
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      {/* Poster Applicant Management Pipeline */}
      {isPoster && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-secondary">
              Applicants Pipeline ({applications.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {applications.length === 0 ? (
              <p className="text-sm text-muted-foreground">No applicants yet.</p>
            ) : (
              applications.map((app) => (
                <div key={app.id} className="rounded-2xl border p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/worker/${app.worker_id_code}`}
                          className="text-base font-extrabold text-secondary hover:text-primary"
                        >
                          {app.worker_name}
                        </Link>
                        <WorkerIdBadge workerId={app.worker_id_code} />
                        <BharosaScoreBadge score={app.worker_bharosa_score} />
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{app.worker_occupation}</span>
                        <span className="inline-flex items-center gap-1 font-bold text-foreground">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                          {app.worker_rating.toFixed(1)}
                        </span>
                        {app.proposed_rate_inr && (
                          <span className="font-bold text-secondary">
                            Proposed: {formatINR(app.proposed_rate_inr)}
                          </span>
                        )}
                      </div>
                    </div>

                    <Badge variant={app.status === 'hired' || app.status === 'completed' ? 'verified' : 'saffron'}>
                      {app.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>

                  {app.note && <p className="text-sm text-foreground">{app.note}</p>}

                  <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || app.status === 'shortlisted'}
                      onClick={() => handleTransitionApp(app.id, 'shortlisted')}
                    >
                      Shortlist
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || app.status === 'interview_call'}
                      onClick={() => handleTransitionApp(app.id, 'interview_call')}
                    >
                      Call / Interview
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="success"
                      disabled={busy || app.status === 'hired'}
                      onClick={() => handleTransitionApp(app.id, 'hired')}
                    >
                      Hire Worker
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={busy || app.status === 'completed'}
                      onClick={() => handleTransitionApp(app.id, 'completed')}
                    >
                      Mark Completed
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy || app.status === 'rejected'}
                      onClick={() => handleTransitionApp(app.id, 'rejected')}
                      className="text-red-600"
                    >
                      Reject
                    </Button>
                    <Button asChild size="sm" variant="default" className="ml-auto">
                      <Link href={`/chat?applicationId=${app.id}`}>
                        <MessageSquare className="h-4 w-4" />
                        Chat
                      </Link>
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
