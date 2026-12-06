'use client';

import { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import {
  Briefcase,
  GitCompare,
  Heart,
  List,
  Map as MapIcon,
  MapPin,
  Mic,
  Navigation,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Truck,
  Wrench,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  AvailabilityChip,
  BharosaScoreBadge,
  VerificationBadge,
  WorkerIdBadge,
} from '@/components/kaamsetu/trust-badges';
import { TradeIcon } from '@/components/kaamsetu/trade-icon';
import { getRecentlyViewedWorkerIds } from '@/components/kaamsetu/recently-viewed-tracker';
import { OCCUPATIONS_SEED } from '@/data/seed';
import type { WorkerWithDistance } from '@/lib/services/workers-service';
import { formatINR, haversineDistanceKm } from '@/lib/utils';
import type { AppLocale } from '@/i18n/config';
import type { AvailabilityStatus, LanguageCode, VerificationLevel } from '@/types/domain';

const WorkerMap = dynamic(
  () => import('@/components/kaamsetu/worker-map').then((m) => m.WorkerMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[460px] items-center justify-center rounded-2xl border bg-muted text-sm font-semibold text-muted-foreground">
        Loading interactive OpenStreetMap...
      </div>
    ),
  }
);

interface DiscoverClientProps {
  initialWorkers: WorkerWithDistance[];
  initialSavedIds: string[];
  isLoggedIn: boolean;
  locale: AppLocale;
}

export function DiscoverClient({
  initialWorkers,
  initialSavedIds,
  isLoggedIn,
  locale,
}: DiscoverClientProps) {
  const [query, setQuery] = useState('');
  const [occupation, setOccupation] = useState('all');
  const [city, setCity] = useState('all');
  const [pincode, setPincode] = useState('');
  const [minExp, setMinExp] = useState(0);
  const [maxWage, setMaxWage] = useState(2000);
  const [minRating, setMinRating] = useState(0);
  const [availability, setAvailability] = useState<AvailabilityStatus | 'all'>('all');
  const [verification, setVerification] = useState<VerificationLevel | 'all'>('all');
  const [language, setLanguage] = useState<LanguageCode | 'all'>('all');
  const [radiusKm, setRadiusKm] = useState(50);
  const [hasPortfolio, setHasPortfolio] = useState(false);
  const [hasOwnTools, setHasOwnTools] = useState(false);
  const [hasOwnTransport, setHasOwnTransport] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);

  const [sortBy, setSortBy] = useState<
    'best_match' | 'nearest' | 'highest_rated' | 'most_experienced' | 'recently_active'
  >('best_match');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [showFilters, setShowFilters] = useState(false);

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  const [savedIds, setSavedIds] = useState<string[]>(initialSavedIds);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [recentWorkerIds, setRecentWorkerIds] = useState<string[]>([]);
  const [aiSearchMsg, setAiSearchMsg] = useState<string | null>(null);
  const [aiParsing, setAiParsing] = useState(false);

  async function runAiSmartSearch(rawQuery: string) {
    if (!rawQuery.trim()) return;
    setAiParsing(true);
    try {
      const res = await fetch('/api/ai/nl-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: rawQuery }),
      });
      if (res.ok) {
        const data = await res.json();
        const f = data.filters;
        if (f.occupation_slug) setOccupation(f.occupation_slug);
        if (f.city) setCity(f.city);
        if (f.max_wage) setMaxWage(f.max_wage);
        if (f.availability) setAvailability(f.availability);
        setQuery('');
        setAiSearchMsg(`AI ${f.explanation}`);
      }
    } finally {
      setAiParsing(false);
    }
  }

  function handleVoiceSearch() {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        start: () => void;
      };
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      const sample = 'mujhe kal Pune mein ek electrician chahiye';
      setQuery(sample);
      runAiSmartSearch(sample);
      return;
    }
    const r = new Rec();
    r.lang = 'hi-IN';
    r.onresult = (e) => {
      const spoken = e.results[0]?.[0]?.transcript ?? '';
      setQuery(spoken);
      runAiSmartSearch(spoken);
    };
    r.start();
  }

  useEffect(() => {
    setRecentWorkerIds(getRecentlyViewedWorkerIds());
  }, []);

  const cities = useMemo(
    () => ['all', ...Array.from(new Set(initialWorkers.map((w) => w.city)))],
    [initialWorkers]
  );

  function handleNearMe() {
    if (!navigator.geolocation) {
      setGpsNotice('GPS unavailable in browser — using Pune city center.');
      setUserLocation({ lat: 18.5204, lng: 73.8567 });
      setSortBy('nearest');
      return;
    }
    setGpsNotice('Locating you...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSortBy('nearest');
        setGpsNotice('Sorted by distance from your GPS location');
      },
      () => {
        setUserLocation({ lat: 18.5204, lng: 73.8567 });
        setSortBy('nearest');
        setGpsNotice('GPS blocked — showing distances from Pune center as fallback.');
      },
      { timeout: 6000 }
    );
  }

  const filteredWorkers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const verRank: Record<VerificationLevel, number> = {
      level_0: 0,
      level_1: 1,
      level_2: 2,
      level_3: 3,
    };

    const list: WorkerWithDistance[] = [];
    for (const w of initialWorkers) {
      if (occupation !== 'all' && w.occupation_slug !== occupation) continue;
      if (city !== 'all' && w.city !== city) continue;
      if (pincode && !w.pincode.startsWith(pincode.trim())) continue;
      if (minExp > 0 && w.years_experience < minExp) continue;
      if (maxWage < 2000 && w.expected_wage_min > maxWage) continue;
      if (minRating > 0 && w.rating_avg < minRating) continue;
      if (availability !== 'all' && w.availability !== availability) continue;
      if (verification !== 'all' && verRank[w.verification_level] < verRank[verification]) continue;
      if (language !== 'all' && !w.languages_spoken.includes(language)) continue;
      if (hasPortfolio && w.portfolio_count < 1) continue;
      if (hasOwnTools && !w.has_own_tools) continue;
      if (hasOwnTransport && !w.has_own_transport) continue;
      if (savedOnly && !savedIds.includes(w.id)) continue;

      if (q) {
        const hay = [
          w.full_name,
          w.worker_id,
          w.occupation_en,
          w.occupation_hi,
          w.occupation_mr,
          w.city,
          w.area,
          w.pincode,
          ...w.skills,
          ...w.specialisations,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) continue;
      }

      const distanceKm = userLocation
        ? haversineDistanceKm(userLocation.lat, userLocation.lng, w.latitude, w.longitude)
        : w.distanceKm;

      if (userLocation && distanceKm !== null && distanceKm > radiusKm) continue;

      list.push({ ...w, distanceKm });
    }

    list.sort((a, b) => {
      if (sortBy === 'nearest') {
        if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
        return b.matchScore - a.matchScore;
      }
      if (sortBy === 'highest_rated') return b.rating_avg - a.rating_avg;
      if (sortBy === 'most_experienced') return b.years_experience - a.years_experience;
      if (sortBy === 'recently_active') {
        return new Date(b.last_active_at).getTime() - new Date(a.last_active_at).getTime();
      }
      return b.matchScore - a.matchScore;
    });

    return list;
  }, [
    initialWorkers,
    query,
    occupation,
    city,
    pincode,
    minExp,
    maxWage,
    minRating,
    availability,
    verification,
    language,
    hasPortfolio,
    hasOwnTools,
    hasOwnTransport,
    savedOnly,
    savedIds,
    userLocation,
    radiusKm,
    sortBy,
  ]);

  async function toggleSave(workerProfileId: string) {
    if (!isLoggedIn) {
      setSavedIds((prev) =>
        prev.includes(workerProfileId)
          ? prev.filter((id) => id !== workerProfileId)
          : [...prev, workerProfileId]
      );
      return;
    }
    const res = await fetch('/api/saved-workers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workerProfileId }),
    });
    if (res.ok) {
      const data = await res.json();
      setSavedIds(data.savedIds);
    }
  }

  function toggleCompare(workerProfileId: string) {
    setCompareIds((prev) => {
      if (prev.includes(workerProfileId)) {
        return prev.filter((id) => id !== workerProfileId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), workerProfileId];
      }
      return [...prev, workerProfileId];
    });
  }

  const compareWorkers = useMemo(
    () => initialWorkers.filter((w) => compareIds.includes(w.id)),
    [initialWorkers, compareIds]
  );

  const recentWorkers = useMemo(
    () =>
      recentWorkerIds
        .map((wid) => initialWorkers.find((w) => w.worker_id === wid))
        .filter(Boolean) as WorkerWithDistance[],
    [recentWorkerIds, initialWorkers]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 pb-28 sm:px-6">
      {/* Header & Search */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
              Discover Verified Skilled Workers
            </h1>
            <p className="text-sm text-muted-foreground">
              Search by trade, skill, city, pincode, or GPS distance — compare up to 3 workers
              side-by-side.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={viewMode === 'list' ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
            >
              <List className="h-4 w-4" />
              List
            </Button>
            <Button
              type="button"
              variant={viewMode === 'map' ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setViewMode('map')}
            >
              <MapIcon className="h-4 w-4" />
              Map
            </Button>
          </div>
        </div>

        {/* Search Toolbar */}
        <Card>
          <CardContent className="space-y-3 pt-5">
            <div className="flex flex-col gap-2.5 md:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && query.trim().split(' ').length >= 3) {
                      e.preventDefault();
                      runAiSmartSearch(query);
                    }
                  }}
                  placeholder='Try "mujhe kal Pune mein ek electrician chahiye" or keyword...'
                  className="pl-11 pr-24"
                />
                <div className="absolute right-1.5 top-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleVoiceSearch}
                    title="Voice Search"
                    aria-label="Voice Search"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-muted"
                  >
                    <Mic className="h-4 w-4 text-primary" />
                  </button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={aiParsing || !query.trim()}
                    onClick={() => runAiSmartSearch(query)}
                    className="min-h-[36px] border-saffron-200 bg-saffron-50 text-saffron-700 hover:bg-saffron-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    AI
                  </Button>
                </div>
              </div>

              <select
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                aria-label="Filter by trade"
                className="flex min-h-[48px] rounded-xl border-2 border-input bg-card px-3 text-sm font-semibold"
              >
                <option value="all">All Trades (12)</option>
                {OCCUPATIONS_SEED.map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.name_en}
                  </option>
                ))}
              </select>

              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-label="Filter by city"
                className="flex min-h-[48px] rounded-xl border-2 border-input bg-card px-3 text-sm font-semibold"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c === 'all' ? 'All Cities' : c}
                  </option>
                ))}
              </select>

              <Button type="button" variant="outline" onClick={handleNearMe}>
                <Navigation className="h-4 w-4 text-primary" />
                Near Me
              </Button>

              <Button
                type="button"
                variant={showFilters ? 'secondary' : 'outline'}
                onClick={() => setShowFilters(!showFilters)}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </Button>
            </div>

            {gpsNotice && (
              <div className="text-xs font-semibold text-saffron-700">{gpsNotice}</div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-muted-foreground">Try AI NL search:</span>
              {[
                'mujhe kal Pune mein ek electrician chahiye',
                'Baner carpenter under 1200',
                'Mumbai waterproofing specialist',
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setQuery(sample);
                    runAiSmartSearch(sample);
                  }}
                  className="rounded-lg border bg-muted/40 px-2.5 py-1 font-medium hover:bg-saffron-50"
                >
                  &ldquo;{sample}&rdquo;
                </button>
              ))}
              {aiSearchMsg && (
                <Badge variant="saffron" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  {aiSearchMsg}
                </Badge>
              )}
            </div>

            {/* Expanded Filter Panel */}
            {showFilters && (
              <div className="grid gap-3 border-t pt-4 sm:grid-cols-2 md:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-bold">Pincode</label>
                  <Input
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="e.g. 411038"
                    maxLength={6}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Min Experience</label>
                  <select
                    value={minExp}
                    onChange={(e) => setMinExp(Number(e.target.value))}
                    className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm"
                  >
                    <option value={0}>Any Experience</option>
                    <option value={3}>3+ years</option>
                    <option value={5}>5+ years</option>
                    <option value={10}>10+ years</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Availability</label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value as AvailabilityStatus | 'all')}
                    className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm"
                  >
                    <option value="all">Any Status</option>
                    <option value="available_now">Available Now</option>
                    <option value="available_from_date">Available Soon</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Verification Level</label>
                  <select
                    value={verification}
                    onChange={(e) => setVerification(e.target.value as VerificationLevel | 'all')}
                    className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm"
                  >
                    <option value="all">All Levels</option>
                    <option value="level_2">Level 2+ (ID Verified)</option>
                    <option value="level_3">Level 3 (Work & ID Verified)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    Max Daily Wage: {maxWage >= 2000 ? 'Any' : formatINR(maxWage)}
                  </label>
                  <input
                    type="range"
                    min={600}
                    max={2000}
                    step={50}
                    value={maxWage}
                    onChange={(e) => setMaxWage(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Min Rating</label>
                  <select
                    value={minRating}
                    onChange={(e) => setMinRating(Number(e.target.value))}
                    className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm"
                  >
                    <option value={0}>Any Rating</option>
                    <option value={4.5}>4.5 ★ & up</option>
                    <option value={4.8}>4.8 ★ & up</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Language Spoken</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as LanguageCode | 'all')}
                    className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm"
                  >
                    <option value="all">Any Language</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="mr">Marathi (मराठी)</option>
                    <option value="en">English</option>
                    <option value="kn">Kannada</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">
                    GPS Radius: {radiusKm} km
                  </label>
                  <input
                    type="range"
                    min={5}
                    max={50}
                    step={5}
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:col-span-2 md:col-span-4">
                  <button
                    type="button"
                    onClick={() => setHasPortfolio(!hasPortfolio)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      hasPortfolio ? 'border-primary bg-primary text-white' : 'bg-background'
                    }`}
                  >
                    Has Portfolio
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasOwnTools(!hasOwnTools)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      hasOwnTools ? 'border-primary bg-primary text-white' : 'bg-background'
                    }`}
                  >
                    Has Own Tools
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasOwnTransport(!hasOwnTransport)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      hasOwnTransport ? 'border-primary bg-primary text-white' : 'bg-background'
                    }`}
                  >
                    Has Own Transport
                  </button>
                  <button
                    type="button"
                    onClick={() => setSavedOnly(!savedOnly)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      savedOnly ? 'border-secondary bg-secondary text-white' : 'bg-background'
                    }`}
                  >
                    Saved / Shortlisted ({savedIds.length})
                  </button>
                </div>
              </div>
            )}

            {/* Results Bar & Sort */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
              <span className="font-bold text-secondary">
                Showing {filteredWorkers.length} skilled worker(s)
              </span>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-muted-foreground">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as
                        | 'best_match'
                        | 'nearest'
                        | 'highest_rated'
                        | 'most_experienced'
                        | 'recently_active'
                    )
                  }
                  aria-label="Sort workers"
                  className="rounded-lg border bg-background px-2.5 py-1.5 font-semibold"
                >
                  <option value="best_match">Best Match</option>
                  <option value="nearest">Nearest Distance</option>
                  <option value="highest_rated">Highest Rated</option>
                  <option value="most_experienced">Most Experienced</option>
                  <option value="recently_active">Most Recently Active</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recently Viewed Strip */}
      {recentWorkers.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Recently Viewed:
          </span>
          {recentWorkers.map((rw) => (
            <Link
              key={rw.id}
              href={`/worker/${rw.worker_id}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border bg-card px-3 py-1.5 text-xs font-semibold hover:border-primary"
            >
              <span>{rw.full_name}</span>
              <span className="text-muted-foreground">({rw.city})</span>
            </Link>
          ))}
        </div>
      )}

      {/* Map OR List View */}
      {viewMode === 'map' ? (
        <WorkerMap workers={filteredWorkers} userLocation={userLocation} />
      ) : filteredWorkers.length === 0 ? (
        <Card className="py-12 text-center">
          <CardContent>
            <p className="text-base font-bold text-secondary">No workers match these filters</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try widening your distance radius, wage ceiling, or city filter.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredWorkers.map((w) => {
            const occName =
              locale === 'hi'
                ? w.occupation_hi
                : locale === 'mr'
                ? w.occupation_mr
                : w.occupation_en;
            const occ = OCCUPATIONS_SEED.find((o) => o.slug === w.occupation_slug);
            const isSaved = savedIds.includes(w.id);
            const isCompared = compareIds.includes(w.id);

            return (
              <Card
                key={w.id}
                className={`flex h-full flex-col justify-between transition-shadow hover:shadow-elevated ${
                  isCompared ? 'ring-2 ring-primary' : ''
                }`}
              >
                <CardContent className="pt-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <Image
                        src={w.avatar_url}
                        alt={w.full_name}
                        width={56}
                        height={56}
                        unoptimized
                        className="h-14 w-14 rounded-2xl border object-cover"
                      />
                      <div>
                        <h3 className="text-base font-bold text-secondary">{w.full_name}</h3>
                        <p className="text-sm font-semibold text-saffron-700">{occName}</p>
                        <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5 text-saffron-500" />
                          <span>
                            {w.area}, {w.city}
                            {w.distanceKm !== null ? ` • ${w.distanceKm} km` : ''}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleSave(w.id)}
                        aria-label={isSaved ? 'Remove from shortlist' : 'Save worker'}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border hover:bg-muted"
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            isSaved ? 'fill-red-500 text-red-500' : 'text-muted-foreground'
                          }`}
                        />
                      </button>
                      <TradeIcon iconKey={occ?.icon_key ?? 'mason'} size="sm" />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <WorkerIdBadge workerId={w.worker_id} />
                    <VerificationBadge level={w.verification_level} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2">
                    <BharosaScoreBadge score={w.bharosa_score} />
                    <div className="flex items-center gap-1 text-sm font-bold text-secondary">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                      <span>{w.rating_avg.toFixed(1)}</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        ({w.reviews_count})
                      </span>
                    </div>
                    <AvailabilityChip status={w.availability} />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {w.skills.slice(0, 3).map((skill) => (
                      <Badge key={skill} variant="outline" className="bg-background">
                        {skill}
                      </Badge>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                        <Briefcase className="h-3.5 w-3.5" />
                        {w.years_experience} yrs
                      </span>
                      {w.has_own_tools && <Wrench className="h-3.5 w-3.5 text-emerald-700" />}
                      {w.has_own_transport && <Truck className="h-3.5 w-3.5 text-navy-700" />}
                    </div>
                    <span className="text-sm font-extrabold text-secondary">
                      {formatINR(w.expected_wage_min)}–{formatINR(w.expected_wage_max)}/d
                    </span>
                  </div>
                </CardContent>

                <div className="flex gap-2 px-5 pb-5 sm:px-6">
                  <Button
                    type="button"
                    variant={isCompared ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => toggleCompare(w.id)}
                    className="shrink-0"
                  >
                    <GitCompare className="h-4 w-4" />
                    {isCompared ? 'Added' : 'Compare'}
                  </Button>
                  <Button asChild variant="secondary" size="sm" className="flex-1">
                    <Link href={`/worker/${w.worker_id}`}>View Digital Card</Link>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Sticky Compare Bar */}
      {compareWorkers.length > 0 && (
        <div className="fixed bottom-16 left-0 right-0 z-40 mx-auto max-w-4xl px-4 md:bottom-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-primary bg-secondary p-3.5 text-secondary-foreground shadow-elevated">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-extrabold text-saffron-200">
                Compare ({compareWorkers.length}/3):
              </span>
              {compareWorkers.map((cw) => (
                <span
                  key={cw.id}
                  className="inline-flex items-center gap-1 rounded-lg bg-navy-700 px-2.5 py-1 font-semibold"
                >
                  {cw.full_name}
                  <button
                    type="button"
                    onClick={() => toggleCompare(cw.id)}
                    aria-label={`Remove ${cw.full_name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCompareIds([])}
                className="text-white hover:bg-navy-700"
              >
                Clear
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={compareWorkers.length < 2}
                onClick={() => setCompareOpen(true)}
              >
                <GitCompare className="h-4 w-4" />
                Compare Now
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Compare Modal */}
      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Side-by-Side Worker Comparison</DialogTitle>
          </DialogHeader>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="p-3 font-bold text-muted-foreground">Metric</th>
                  {compareWorkers.map((w) => (
                    <th key={w.id} className="p-3 font-extrabold text-secondary">
                      <div>{w.full_name}</div>
                      <div className="text-xs font-semibold text-saffron-700">
                        {w.occupation_en}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                <tr>
                  <td className="p-3 font-semibold">Bharosa Score</td>
                  {compareWorkers.map((w) => (
                    <td key={w.id} className="p-3 font-extrabold text-emerald-700">
                      {w.bharosa_score} / 100
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Verification</td>
                  {compareWorkers.map((w) => (
                    <td key={w.id} className="p-3">
                      <VerificationBadge level={w.verification_level} />
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Rating</td>
                  {compareWorkers.map((w) => (
                    <td key={w.id} className="p-3 font-bold">
                      {w.rating_avg.toFixed(1)} ★ ({w.reviews_count})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Experience</td>
                  {compareWorkers.map((w) => (
                    <td key={w.id} className="p-3">
                      {w.years_experience} years
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Daily Wage Range</td>
                  {compareWorkers.map((w) => (
                    <td key={w.id} className="p-3 font-bold text-secondary">
                      {formatINR(w.expected_wage_min)}–{formatINR(w.expected_wage_max)}/day
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Jobs Completed</td>
                  {compareWorkers.map((w) => (
                    <td key={w.id} className="p-3">
                      {w.jobs_completed_count} ({w.repeat_customers_count} repeat)
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Portfolio Items</td>
                  {compareWorkers.map((w) => (
                    <td key={w.id} className="p-3">
                      {w.portfolio_count} project(s)
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Tools & Transport</td>
                  {compareWorkers.map((w) => (
                    <td key={w.id} className="p-3 text-xs">
                      {w.has_own_tools ? 'Own Tools' : 'Basic'} •{' '}
                      {w.has_own_transport ? 'Own Transport' : 'Transit'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Location / Distance</td>
                  {compareWorkers.map((w) => (
                    <td key={w.id} className="p-3 text-xs">
                      {w.area}, {w.city}
                      {w.distanceKm !== null ? ` (${w.distanceKm} km away)` : ''}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3" />
                  {compareWorkers.map((w) => (
                    <td key={w.id} className="p-3">
                      <Button asChild size="sm" variant="secondary" className="w-full">
                        <Link href={`/worker/${w.worker_id}`}>View Full Card</Link>
                      </Button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
