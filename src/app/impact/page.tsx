import Link from 'next/link';
import {
  Award,
  BarChart3,
  Briefcase,
  Clock,
  Globe,
  Mic,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { computeLiveImpactAnalytics } from '@/app/api/impact/route';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Platform Impact & Workforce Metrics',
  description:
    'Measured platform telemetry on worker onboarding, ID verification adoption, wage fairness uplift, city/language split, and methodology.',
};

export default function ImpactDashboardPage() {
  const stats = computeLiveImpactAnalytics();

  const langLabels: Record<string, string> = {
    hi: 'हिन्दी (Hindi)',
    mr: 'मराठी (Marathi)',
    en: 'English',
    kn: 'ಕನ್ನಡ (Kannada)',
    ta: 'தமிழ் (Tamil)',
    te: 'తెలుగు (Telugu)',
    bn: 'বাংলা (Bengali)',
    gu: 'ગુજરાતી (Gujarati)',
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="verified" className="gap-1">
            <BarChart3 className="h-3.5 w-3.5" />
            Public Measurable Impact & Transparency
          </Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-secondary sm:text-3xl">
            KAAM-SETU Ecosystem Impact Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time transparency metrics from our live seeded & active workforce network.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/discover">Explore Workers</Link>
          </Button>
          <Button asChild>
            <Link href="/safety">Fair Wages & Safety</Link>
          </Button>
        </div>
      </div>

      {/* Seeded Demo Data Notice & Methodology */}
      <Card className="border-saffron-200 bg-saffron-50/50">
        <CardContent className="space-y-2 pt-5 text-xs leading-relaxed text-foreground">
          <p className="font-bold text-secondary">
            Seeded Demo Data & Methodology Note
          </p>
          <p>
            Metrics combine our curated <strong>55-worker Indian baseline dataset</strong> (12 skilled trades,
            8 cities, 18 sample jobs) with live in-session interactions (new worker signups, verifications, job posts,
            and completions). Time-to-hire measures hours from job posting to worker hire acceptance; wage fairness tracks
            offered job rates against state statutory &amp; city multiplier benchmarks (e.g. Mumbai 1.12x, Bengaluru 1.10x,
            Pune 1.00x).
          </p>
        </CardContent>
      </Card>

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Workers Onboarded</span>
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-secondary">
              {stats.totalWorkers}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.voiceOnboardedCount} onboarded via Voice AI
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Trust-Verified Profiles (L2/L3)</span>
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-emerald-700">
              {stats.verifiedWorkers}{' '}
              <span className="text-base font-bold">({stats.verifiedPct}%)</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Avg Bharosa Score: {stats.avgBharosa}/100
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Jobs Posted & Filled</span>
              <Briefcase className="h-4 w-4 text-navy-700" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-secondary">
              {stats.jobsFilled} / {stats.totalJobsPosted}
            </div>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              Avg time-to-hire: {stats.avgTimeToHireHrs} hrs
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Estimated Wage Uplift</span>
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-primary">
              +{stats.avgWageUpliftPct}%
            </div>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <Award className="h-3.5 w-3.5" />
              {stats.totalWorkCertificates} verifiable certificates issued
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Breakdowns */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cities Covered ({stats.citiesBreakdown.length})</CardTitle>
            <CardDescription>Geographic spread across urban & tier-2 hubs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.citiesBreakdown.map((item) => (
              <div key={item.city} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>{item.city}</span>
                  <span className="text-secondary">{item.count} workers</span>
                </div>
                <Progress
                  value={Math.round((item.count / Math.max(1, stats.totalWorkers)) * 100)}
                  className="h-2"
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Occupations Covered ({stats.occupationsBreakdown.length})
            </CardTitle>
            <CardDescription>Skilled & semi-skilled trade representation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {stats.occupationsBreakdown.slice(0, 8).map((item) => (
              <div key={item.occupation} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>{item.occupation}</span>
                  <span className="text-secondary">{item.count}</span>
                </div>
                <Progress
                  value={Math.round((item.count / Math.max(1, stats.totalWorkers)) * 100)}
                  className="h-2"
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Globe className="h-4 w-4 text-primary" />
              Language Accessibility Split
            </CardTitle>
            <CardDescription>Spoken languages across verified profiles</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.languageSplit.map((item) => (
              <div key={item.lang} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>{langLabels[item.lang] ?? item.lang.toUpperCase()}</span>
                  <span className="text-secondary">{item.count} profiles</span>
                </div>
                <Progress
                  value={Math.round((item.count / Math.max(1, stats.totalWorkers)) * 100)}
                  className="h-2"
                />
              </div>
            ))}
            <div className="mt-4 rounded-xl border bg-saffron-50/50 p-3 text-xs text-secondary">
              <Mic className="mr-1.5 inline h-4 w-4 text-primary" />
              <strong>{Math.round((stats.voiceOnboardedCount / Math.max(1, stats.totalWorkers)) * 100)}%</strong>{' '}
              of seeded workers represent voice-first low-literacy onboarding in Hindi & Marathi.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
