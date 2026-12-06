import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { JobDetailClient } from '@/components/kaamsetu/job-detail-client';
import { ReportModal } from '@/components/kaamsetu/report-modal';
import { BharosaScoreBadge, VerificationBadge } from '@/components/kaamsetu/trust-badges';
import { rankWorkersForJob } from '@/lib/ai/matching-engine';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const [{ jobId }, session] = await Promise.all([params, getCurrentSession()]);
  const store = getDemoStore();
  const job = store.jobs.find((j) => j.id === jobId);

  if (!job) {
    notFound();
  }

  const applications = store.applications.filter((a) => a.job_id === job.id);
  const myWorker = session?.role === 'worker' ? getOrCreateWorkerForSession(session) : null;
  const isPoster = Boolean(session && (job.poster_user_id === session.id || session.role === 'admin'));
  const aiMatches = rankWorkersForJob(job, store.workers).slice(0, 3);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/jobs">
            <ArrowLeft className="h-4 w-4" />
            Back to Jobs
          </Link>
        </Button>
        <ReportModal
          targetLabel={job.title}
          reportedUserId={job.poster_user_id}
          reportedJobId={job.id}
          isLoggedIn={Boolean(session)}
        />
      </div>

      <JobDetailClient
        initialJob={job}
        initialApplications={applications}
        userRole={session?.role ?? null}
        isPoster={isPoster}
        myWorkerProfileId={myWorker?.id}
      />

      {aiMatches.length > 0 && (
        <Card className="border-2 border-saffron-200 bg-saffron-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-secondary">
              <Sparkles className="h-5 w-5 text-primary" />
              AI Best Worker Matches for This Job
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {aiMatches.map((m) => (
              <div key={m.worker.id} className="rounded-2xl border bg-card p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/worker/${m.worker.worker_id}`}
                    className="font-extrabold text-secondary hover:text-primary"
                  >
                    {m.worker.full_name}
                  </Link>
                  <Badge variant="saffron">{m.matchPercentage}%</Badge>
                </div>
                <p className="text-xs font-semibold text-emerald-800">{m.explanation}</p>
                <div className="flex flex-wrap gap-1.5">
                  <VerificationBadge level={m.worker.verification_level} />
                  <BharosaScoreBadge score={m.worker.bharosa_score} />
                </div>
                <Button asChild size="sm" variant="secondary" className="w-full">
                  <Link href={`/worker/${m.worker.worker_id}`}>Inspect & Invite</Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
