import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  HardHat,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LanguageSwitcher } from '@/components/kaamsetu/language-switcher';
import { TradeIcon } from '@/components/kaamsetu/trade-icon';
import { WorkerPreviewCard } from '@/components/kaamsetu/worker-preview-card';
import { HowItWorksTabs } from '@/features/i18n/how-it-works-tabs';
import {
  OCCUPATIONS_SEED,
  WORKERS_SEED,
  getPlatformImpactSummary,
} from '@/data/seed';
import { formatINR } from '@/lib/utils';
import type { AppLocale } from '@/i18n/config';

export default async function HomePage() {
  const [t, locale] = await Promise.all([getTranslations(), getLocale()]);
  const appLocale = locale as AppLocale;
  const impact = getPlatformImpactSummary();

  const heroWorker = WORKERS_SEED[0]!;
  // Showcase 6 top verified workers across cities & trades
  const featuredWorkers = [
    WORKERS_SEED[0], // Ramesh Kamble - Electrician Pune
    WORKERS_SEED[2], // Irfan Ansari - Carpenter Pune
    WORKERS_SEED[4], // Laxmi Pawar - Painter Pune
    WORKERS_SEED[8], // Deepak Verma - AC Tech Mumbai
    WORKERS_SEED[13], // Amol Jadhav - Furniture Craftsman Nashik
    WORKERS_SEED[19], // Manjunath Gowda - Carpenter Bengaluru
  ].filter((w): w is (typeof WORKERS_SEED)[number] => Boolean(w));

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b bg-gradient-to-br from-saffron-50 via-background to-navy-50 py-10 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {/* First-screen prominent Language Picker */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Badge variant="saffron" className="gap-1.5 px-3 py-1 text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5" />
              {t('landing.heroBadge')}
            </Badge>
            <LanguageSwitcher currentLocale={appLocale} variant="prominent" />
          </div>

          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="text-3xl font-extrabold tracking-tight text-secondary sm:text-5xl sm:leading-[1.15]">
                {t('landing.heroTitle')}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {t('landing.heroDesc')}
              </p>

              {/* Thumb-friendly Role CTAs */}
              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                <Link
                  href="/auth?role=worker"
                  className="group flex min-h-[76px] flex-col justify-between rounded-2xl border-2 border-primary bg-primary p-4 text-primary-foreground shadow-elevated transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <HardHat className="h-6 w-6" />
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                  <div className="mt-2">
                    <div className="text-base font-extrabold">{t('landing.ctaWorker')}</div>
                    <div className="text-xs text-white">{t('landing.ctaWorkerSub')}</div>
                  </div>
                </Link>

                <Link
                  href="/discover"
                  className="group flex min-h-[76px] flex-col justify-between rounded-2xl border-2 border-secondary bg-secondary p-4 text-secondary-foreground shadow-card transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <Search className="h-6 w-6" />
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                  <div className="mt-2">
                    <div className="text-base font-extrabold">{t('landing.ctaCustomer')}</div>
                    <div className="text-xs text-navy-100">{t('landing.ctaCustomerSub')}</div>
                  </div>
                </Link>

                <Link
                  href="/auth?role=contractor"
                  className="group flex min-h-[76px] flex-col justify-between rounded-2xl border-2 border-border bg-card p-4 text-foreground shadow-card transition-transform hover:-translate-y-0.5 hover:border-secondary"
                >
                  <div className="flex items-center justify-between">
                    <Building2 className="h-6 w-6 text-secondary" />
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
                  </div>
                  <div className="mt-2">
                    <div className="text-base font-extrabold text-secondary">
                      {t('landing.ctaContractor')}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {t('landing.ctaContractorSub')}
                    </div>
                  </div>
                </Link>
              </div>
            </div>

            {/* Digital Identity Card Mock Preview */}
            <div className="lg:col-span-5">
              <Card className="overflow-hidden border-2 border-navy-100 shadow-elevated">
                <div className="bg-secondary px-5 py-4 text-secondary-foreground">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-widest text-saffron-200">
                      KAAM-SETU DIGITAL WORKER ID
                    </span>
                    <Badge variant="verified" className="border-0 bg-emerald-700 text-white">
                      L3 Verified
                    </Badge>
                  </div>
                  <div className="mt-3 flex items-center gap-3.5">
                    <Image
                      src={heroWorker.avatar_url}
                      alt={heroWorker.full_name}
                      width={64}
                      height={64}
                      unoptimized
                      className="h-16 w-16 rounded-2xl border-2 border-saffron-500"
                    />
                    <div>
                      <div className="text-lg font-extrabold">{heroWorker.full_name}</div>
                      <div className="text-sm text-navy-100">
                        {appLocale === 'hi'
                          ? heroWorker.occupation_hi
                          : appLocale === 'mr'
                          ? heroWorker.occupation_mr
                          : heroWorker.occupation_en}{' '}
                        • {heroWorker.area}, {heroWorker.city}
                      </div>
                      <div className="mt-1 font-mono text-xs font-bold text-saffron-200">
                        {heroWorker.worker_id}
                      </div>
                    </div>
                  </div>
                </div>
                <CardContent className="grid grid-cols-3 gap-3 pt-4 text-center">
                  <div className="rounded-xl bg-muted/60 p-2.5">
                    <div className="text-lg font-extrabold text-emerald-700">
                      {heroWorker.bharosa_score}/100
                    </div>
                    <div className="text-[11px] font-semibold text-muted-foreground">
                      {t('common.bharosaScore')}
                    </div>
                  </div>
                  <div className="rounded-xl bg-muted/60 p-2.5">
                    <div className="text-lg font-extrabold text-secondary">
                      {heroWorker.jobs_completed_count}+
                    </div>
                    <div className="text-[11px] font-semibold text-muted-foreground">
                      Confirmed Jobs
                    </div>
                  </div>
                  <div className="flex flex-col items-center justify-center rounded-xl bg-saffron-50 p-2.5 text-saffron-700">
                    <QrCode className="h-6 w-6" />
                    <div className="mt-0.5 text-[11px] font-bold">Scan Card</div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Impact Strip */}
      <section className="border-b bg-card py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t('landing.impactTitle')}
            </p>
            <Link
              href="/impact"
              className="text-xs font-extrabold text-primary hover:underline"
            >
              View Full Impact Dashboard →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border bg-background p-4">
              <div className="text-2xl font-extrabold text-primary sm:text-3xl">
                {impact.totalWorkers}+
              </div>
              <div className="mt-1 text-xs font-semibold text-muted-foreground">
                {t('landing.statWorkers')}
              </div>
            </div>
            <div className="rounded-2xl border bg-background p-4">
              <div className="text-2xl font-extrabold text-emerald-700 sm:text-3xl">
                {impact.verifiedWorkers}
              </div>
              <div className="mt-1 text-xs font-semibold text-muted-foreground">
                {t('landing.statVerified')}
              </div>
            </div>
            <div className="rounded-2xl border bg-background p-4">
              <div className="text-2xl font-extrabold text-secondary sm:text-3xl">
                {impact.citiesCount}
              </div>
              <div className="mt-1 text-xs font-semibold text-muted-foreground">
                {t('landing.statCities')} ({impact.cities.slice(0, 3).join(', ')})
              </div>
            </div>
            <div className="rounded-2xl border bg-background p-4">
              <div className="text-2xl font-extrabold text-secondary sm:text-3xl">
                {impact.tradesCount}
              </div>
              <div className="mt-1 text-xs font-semibold text-muted-foreground">
                {t('landing.statTrades')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How KAAM-SETU Works */}
      <section className="py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-2xl font-extrabold text-secondary sm:text-3xl">
            {t('landing.howTitle')}
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <Card>
              <CardContent className="pt-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-saffron-50 text-saffron-600">
                  <QrCode className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-secondary">
                  {t('landing.step1Title')}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t('landing.step1Desc')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-800">
                  <Camera className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-secondary">
                  {t('landing.step2Title')}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t('landing.step2Desc')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-secondary">
                  {t('landing.step3Title')}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t('landing.step3Desc')}
                </p>
              </CardContent>
            </Card>
          </div>

          <HowItWorksTabs
            labels={{
              roleWorkerTab: t('landing.roleWorkerTab'),
              roleCustomerTab: t('landing.roleCustomerTab'),
              roleVerifierTab: t('landing.roleVerifierTab'),
              workerSteps: [
                t('landing.workerFlow1'),
                t('landing.workerFlow2'),
                t('landing.workerFlow3'),
              ],
              customerSteps: [
                t('landing.customerFlow1'),
                t('landing.customerFlow2'),
                t('landing.customerFlow3'),
              ],
              verifierSteps: [
                t('landing.verifierFlow1'),
                t('landing.verifierFlow2'),
                t('landing.verifierFlow3'),
              ],
            }}
          />
        </div>
      </section>

      {/* Ecosystem Narrative: Problem -> Solution -> Innovation -> Feasibility -> Roadmap */}
      <section className="border-t bg-card py-10">
        <div className="mx-auto max-w-7xl space-y-5 px-4 sm:px-6">
          <div>
            <Badge variant="saffron">{t('landing.storyBadge')}</Badge>
            <h2 className="mt-2 text-2xl font-extrabold text-secondary sm:text-3xl">
              {t('landing.storyTitle')}
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { title: t('landing.storyProblemTitle'), desc: t('landing.storyProblemDesc') },
              { title: t('landing.storySolutionTitle'), desc: t('landing.storySolutionDesc') },
              { title: t('landing.storyInnovationTitle'), desc: t('landing.storyInnovationDesc') },
              { title: t('landing.storyFeasibilityTitle'), desc: t('landing.storyFeasibilityDesc') },
              { title: t('landing.storyRoadmapTitle'), desc: t('landing.storyRoadmapDesc') },
            ].map((item) => (
              <Card key={item.title} className="bg-background">
                <CardContent className="space-y-1.5 pt-5">
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-primary">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Verified Workers */}
      <section id="featured-workers" className="border-t bg-muted/40 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-secondary sm:text-3xl">
                {t('landing.featuredTitle')}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('landing.featuredSubtitle')}
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/discover">
                <Users className="h-4 w-4" />
                {t('nav.discover')} ({impact.totalWorkers}+)
              </Link>
            </Button>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredWorkers.map((worker) => (
              <WorkerPreviewCard
                key={worker.id}
                worker={worker}
                locale={appLocale}
                labels={{
                  perDay: t('common.perDay'),
                  yearsExp: t('common.yearsExp'),
                  ownTools: t('common.ownTools'),
                  ownTransport: t('common.ownTransport'),
                  viewProfile: t('common.viewProfile'),
                  now: t('common.availableNow'),
                  soon: t('common.availableSoon'),
                  busy: t('common.busy'),
                }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Trades & Wage Benchmarks */}
      <section className="border-t bg-card py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-2xl font-extrabold text-secondary sm:text-3xl">
            {t('landing.tradesTitle')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('landing.tradesSubtitle')}</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {OCCUPATIONS_SEED.map((occ) => {
              const title =
                appLocale === 'hi'
                  ? occ.name_hi
                  : appLocale === 'mr'
                  ? occ.name_mr
                  : occ.name_en;
              return (
                <div
                  key={occ.id}
                  className="flex items-start gap-3 rounded-2xl border bg-background p-4 shadow-sm"
                >
                  <TradeIcon iconKey={occ.icon_key} size="md" />
                  <div className="min-w-0">
                    <div className="truncate font-bold text-secondary">{title}</div>
                    <div className="text-xs text-muted-foreground">{occ.category}</div>
                    <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Fair: {formatINR(occ.min_daily_wage_inr)}–
                      {formatINR(occ.recommended_daily_wage_inr)}
                      {t('common.perDay')}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
