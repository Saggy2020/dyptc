'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Flame,
  MapPin,
  Navigation,
  Plus,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { TradeIcon } from '@/components/kaamsetu/trade-icon';
import { DISCOVERY_PAGE_SIZE } from '@/constants/india-workforce';
import { OCCUPATIONS_SEED } from '@/data/seed';
import { formatINR, haversineDistanceKm } from '@/lib/utils';
import type { JobWithMeta } from '@/lib/services/jobs-service';
import type { UrgencyLevel, UserRole } from '@/types/domain';

interface JobsFeedClientProps {
  initialJobs: JobWithMeta[];
  appliedJobIds: string[];
  userRole: UserRole | null;
}

export function JobsFeedClient({
  initialJobs,
  appliedJobIds: initialApplied,
  userRole,
}: JobsFeedClientProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [visibleCount, setVisibleCount] = useState(DISCOVERY_PAGE_SIZE);
  const [occupation, setOccupation] = useState('all');
  const [city, setCity] = useState('all');
  const [urgency, setUrgency] = useState<UrgencyLevel | 'all'>('all');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [appliedJobIds, setAppliedJobIds] = useState<string[]>(initialApplied);

  // Quick apply modal state
  const [applyJob, setApplyJob] = useState<JobWithMeta | null>(null);
  const [note, setNote] = useState('');
  const [proposedRate, setProposedRate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState<string | null>(null);

  const cities = useMemo(
    () => ['all', ...Array.from(new Set(initialJobs.map((j) => j.city)))],
    [initialJobs]
  );

  function handleWorkNearMeToday() {
    setUrgency('today');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => setUserCoords({ lat: 18.5204, lng: 73.8567 }),
        { timeout: 5000 }
      );
    } else {
      setUserCoords({ lat: 18.5204, lng: 73.8567 });
    }
  }

  const filteredJobs = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return initialJobs
      .filter((j) => {
        if (occupation !== 'all' && j.occupation_slug !== occupation) return false;
        if (city !== 'all' && j.city !== city) return false;
        if (urgency !== 'all' && j.urgency !== urgency) return false;
        if (q) {
          const hay = [j.title, j.description, j.city, j.area, j.category, ...j.required_skills]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((j) => ({
        ...j,
        distanceKm: userCoords
          ? haversineDistanceKm(userCoords.lat, userCoords.lng, j.latitude, j.longitude)
          : j.distanceKm,
      }));
  }, [initialJobs, deferredQuery, occupation, city, urgency, userCoords]);

  async function submitApplication(e: React.FormEvent) {
    e.preventDefault();
    if (!applyJob) return;
    setSubmitting(true);
    setApplyFeedback(null);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: applyJob.id,
          note: note.trim() || undefined,
          proposedRateInr: proposedRate ? Number(proposedRate) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApplyFeedback(data.error ?? 'Could not apply');
        return;
      }
      setAppliedJobIds([...appliedJobIds, applyJob.id]);
      setApplyJob(null);
      setNote('');
      setProposedRate('');
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
            Local Jobs & Project Opportunities
          </h1>
          <p className="text-sm text-muted-foreground">
            Transparent wages, local site requirements, and 1-tap applications for skilled workers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={handleWorkNearMeToday}>
            <Navigation className="h-4 w-4 text-primary" />
            Work Near Me Today
          </Button>
          {(userRole === 'customer' || userRole === 'contractor' || !userRole) && (
            <Button asChild>
              <Link href={userRole ? '/jobs/new' : '/auth?role=customer'}>
                <Plus className="h-4 w-4" />
                Post a Job
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 pt-5 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search jobs by skill, area, or trade"
              placeholder="Search wiring, plaster, modular kitchen, Pune..."
              className="pl-11"
            />
          </div>
          <select
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
            aria-label="Filter jobs by trade"
            className="flex min-h-[48px] rounded-xl border-2 border-input bg-card px-3 text-sm font-semibold"
          >
            <option value="all">All Trades</option>
            {OCCUPATIONS_SEED.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.name_en}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              aria-label="Filter jobs by city"
              className="flex min-h-[48px] flex-1 rounded-xl border-2 border-input bg-card px-3 text-sm font-semibold"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Cities' : c}
                </option>
              ))}
            </select>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as UrgencyLevel | 'all')}
              aria-label="Filter by urgency"
              className="flex min-h-[48px] flex-1 rounded-xl border-2 border-input bg-card px-3 text-sm font-semibold"
            >
              <option value="all">All Urgency</option>
              <option value="today">Today</option>
              <option value="urgent">Urgent</option>
              <option value="normal">Normal</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Jobs Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {filteredJobs.slice(0, visibleCount).map((job) => {
          const occ = OCCUPATIONS_SEED.find((o) => o.slug === job.occupation_slug);
          const alreadyApplied = appliedJobIds.includes(job.id);
          const budgetText =
            job.budget_min_inr === job.budget_max_inr
              ? formatINR(job.budget_min_inr)
              : `${formatINR(job.budget_min_inr)}–${formatINR(job.budget_max_inr)}`;

          return (
            <Card key={job.id} className="flex flex-col justify-between transition-shadow hover:shadow-elevated">
              <CardContent className="space-y-3 pt-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <TradeIcon iconKey={occ?.icon_key ?? 'mason'} size="md" />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={
                            job.status === 'open'
                              ? 'verified'
                              : job.status === 'in_progress'
                              ? 'saffron'
                              : 'secondary'
                          }
                        >
                          {job.status.replace('_', ' ')}
                        </Badge>
                        {job.urgency !== 'normal' && (
                          <Badge variant="destructive" className="gap-1">
                            <Flame className="h-3 w-3" />
                            {job.urgency.toUpperCase()}
                          </Badge>
                        )}
                        {job.matchReason && (
                          <Badge variant="saffron" className="gap-1">
                            <Sparkles className="h-3 w-3" />
                            {job.matchReason}
                          </Badge>
                        )}
                      </div>
                      <h2 className="mt-2 text-lg font-extrabold text-secondary">{job.title}</h2>
                      <p className="text-xs font-semibold text-muted-foreground">
                        Posted by {job.poster_name}{' '}
                        {job.poster_is_business ? '(Contractor/Business)' : '(Homeowner)'}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="line-clamp-2 text-sm text-foreground">{job.description}</p>

                <div className="flex flex-wrap gap-1.5">
                  {job.required_skills.map((s) => (
                    <Badge key={s} variant="outline" className="bg-background">
                      {s}
                    </Badge>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/60 p-3 text-xs sm:grid-cols-3">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <MapPin className="h-3.5 w-3.5 text-saffron-600" />
                    <span>
                      {job.area}, {job.city}
                      {job.distanceKm !== null ? ` (${job.distanceKm} km)` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Clock className="h-3.5 w-3.5 text-navy-700" />
                    <span>
                      {job.duration_label} • Start {job.start_date}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Users className="h-3.5 w-3.5 text-emerald-700" />
                    <span>
                      {job.workers_hired}/{job.workers_needed} worker(s) hired
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div>
                    <div className="text-base font-extrabold text-secondary">
                      {budgetText}{' '}
                      <span className="text-xs font-medium text-muted-foreground">
                        ({job.budget_type.replace('_', ' ')})
                      </span>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-muted-foreground">
                    {job.applications_count} applicant(s)
                  </div>
                </div>
              </CardContent>

              <div className="flex gap-2 px-5 pb-5 sm:px-6">
                <Button asChild variant="outline" className="flex-1">
                  <Link href={`/jobs/${job.id}`}>View Details</Link>
                </Button>
                {job.status === 'open' && userRole === 'worker' && (
                  alreadyApplied ? (
                    <Button asChild variant="success" className="flex-1">
                      <Link href={`/jobs/${job.id}`}>
                        <CheckCircle2 className="h-4 w-4" />
                        Applied
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      className="flex-1"
                      onClick={() => {
                        setApplyJob(job);
                        setProposedRate(String(job.budget_min_inr));
                        setApplyFeedback(null);
                      }}
                    >
                      <Briefcase className="h-4 w-4" />
                      1-Tap Apply
                    </Button>
                  )
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {filteredJobs.length > visibleCount && (
        <div className="flex justify-center">
          <Button
            type="button"
            variant="outline"
            onClick={() => setVisibleCount((c) => c + DISCOVERY_PAGE_SIZE)}
          >
            Show More Jobs ({filteredJobs.length - visibleCount} remaining)
          </Button>
        </div>
      )}

      {/* 1-Tap Apply Modal */}
      <Dialog open={Boolean(applyJob)} onOpenChange={() => setApplyJob(null)}>
        {applyJob && (
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Apply: {applyJob.title}</DialogTitle>
            </DialogHeader>
            <form onSubmit={submitApplication} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="app-rate">Your Proposed Rate (₹)</Label>
                <Input
                  id="app-rate"
                  type="number"
                  value={proposedRate}
                  onChange={(e) => setProposedRate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="app-note">Short Note to Customer (Optional)</Label>
                <Textarea
                  id="app-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Mention your tools, availability, or similar projects done nearby..."
                />
              </div>
              {applyFeedback && (
                <p className="text-xs font-semibold text-red-700">{applyFeedback}</p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Confirm Application'}
              </Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
