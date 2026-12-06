import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  CheckCircle2,
  Compass,
  ImagePlus,
  QrCode,
  ShieldCheck,
  Sparkles,
  UserCog,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { WorkerIdBadge, BharosaScoreBadge } from '@/components/kaamsetu/trust-badges';
import { DpdpDeleteButton } from '@/components/kaamsetu/dpdp-delete-button';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { computeProfileCompleteness } from '@/lib/utils';

export default async function OnboardingPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/auth');
  }

  const t = await getTranslations('onboarding');
  const worker = session.role === 'worker' ? getOrCreateWorkerForSession(session) : null;

  const completeness = worker
    ? computeProfileCompleteness({
        hasPhoto: Boolean(worker.avatar_url),
        hasBio: worker.bio.trim().length >= 15,
        skillsCount: worker.skills.length,
        hasLocation: Boolean(worker.city && worker.area && worker.pincode),
        hasWage: worker.expected_wage_min > 0,
        hasToolsOrTransport: worker.has_own_tools || worker.has_own_transport,
        portfolioCount: worker.portfolio_count,
        verificationLevel: worker.verification_level,
      })
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <Card className="border-2 border-saffron-200 bg-gradient-to-br from-saffron-50/70 to-card">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-2xl text-secondary">
                {t('welcomeTitle')}, {session.fullName}!
              </CardTitle>
              <CardDescription className="mt-1">
                Role: <strong className="uppercase text-foreground">{session.role}</strong> •{' '}
                {worker?.city || session.city || 'India'}{' '}
                {session.isDemo ? '(Demo Mode Session)' : ''}
              </CardDescription>
            </div>
            {worker && (
              <div className="flex flex-col items-end gap-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  {t('workerIdAssigned')}
                </span>
                <WorkerIdBadge workerId={worker.worker_id} />
              </div>
            )}
          </div>
        </CardHeader>

        {worker && completeness && (
          <CardContent className="space-y-4">
            <div className="rounded-2xl border bg-card p-4">
              <div className="flex items-center justify-between text-sm font-bold">
                <span>{t('completenessTitle')}</span>
                <span className="text-primary">{completeness.percentage}%</span>
              </div>
              <Progress value={completeness.percentage} className="mt-2" />
              {completeness.nudges.length > 0 && (
                <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                  {completeness.nudges.slice(0, 3).map((n) => (
                    <li key={n} className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-saffron-500" />
                      {n}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Button asChild size="lg" variant="default">
                <Link href="/onboarding/voice">
                  <Sparkles className="h-4 w-4" />
                  Voice Onboarding
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/onboarding/profile">
                  <UserCog className="h-4 w-4" />
                  Edit Profile
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/portfolio">
                  <ImagePlus className="h-4 w-4" />
                  Work Portfolio ({worker.portfolio_count})
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href={`/worker/${worker.worker_id}`}>
                  <QrCode className="h-4 w-4" />
                  QR & PDF ID Card
                </Link>
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
              <BharosaScoreBadge score={worker.bharosa_score} />
              <span className="text-xs font-semibold text-muted-foreground">
                {worker.area}, {worker.city} • {worker.skills.slice(0, 3).join(', ')}
              </span>
            </div>
          </CardContent>
        )}

        {!worker && (
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/discover">
                <Compass className="h-4 w-4" />
                Discover & Compare Workers
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/scan">
                <QrCode className="h-4 w-4" />
                Scan Worker QR Card
              </Link>
            </Button>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-secondary">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            Verified Digital Workspace Active
          </CardTitle>
          <CardDescription>
            Digital profile editing, before/after work portfolio uploads with SHA-256 & EXIF checks,
            A6 PDF ID cards, live QR scanner, and multi-filter worker discovery & 3-worker compare
            are live.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            DPDP Act Consent Recorded • Minimal PII Mode Active
          </div>
          <DpdpDeleteButton label={t('deleteDataBtn')} />
        </CardContent>
      </Card>
    </div>
  );
}
