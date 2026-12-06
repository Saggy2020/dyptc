'use client';

import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  List,
  Map as MapIcon,
  Mic,
  Navigation,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { Input } from '@/components/ui/input';
import { getRecentlyViewedWorkerIds } from '@/components/kaamsetu/recently-viewed-tracker';
import { OCCUPATIONS_SEED } from '@/data/seed';
import { COMPARE_MAX_WORKERS, DISCOVERY_PAGE_SIZE } from '@/constants/india-workforce';
import {
  filterAndSortWorkers,
  type DiscoverSortMode,
} from '@/features/discovery/discover-helpers';
import { WorkerFilterPanel } from '@/features/discovery/worker-filter-panel';
import { WorkerDirectoryCard } from '@/features/discovery/worker-directory-card';
import { WorkerCompareTray } from '@/features/discovery/worker-compare-dialog';
import type { WorkerWithDistance } from '@/lib/services/workers-service';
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
  const deferredQuery = useDeferredValue(query);
  const [visibleCount, setVisibleCount] = useState(DISCOVERY_PAGE_SIZE);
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

  const [sortBy, setSortBy] = useState<DiscoverSortMode>('best_match');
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
      } else {
        setAiSearchMsg('AI search unavailable right now — filtering by keyword instead.');
      }
    } catch {
      setAiSearchMsg('Offline — using local keyword & trade filters.');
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

  const filteredWorkers = useMemo(
    () =>
      filterAndSortWorkers(initialWorkers, {
        query: deferredQuery,
        occupation,
        city,
        pincode,
        minExp,
        maxWage,
        minRating,
        availability,
        verification,
        language,
        radiusKm,
        hasPortfolio,
        hasOwnTools,
        hasOwnTransport,
        savedOnly,
        savedIds,
        userLocation,
        sortBy,
      }),
    [
      initialWorkers,
      deferredQuery,
      occupation,
      city,
      pincode,
      minExp,
      maxWage,
      minRating,
      availability,
      verification,
      language,
      radiusKm,
      hasPortfolio,
      hasOwnTools,
      hasOwnTransport,
      savedOnly,
      savedIds,
      userLocation,
      sortBy,
    ]
  );

  async function toggleSave(workerProfileId: string) {
    if (!isLoggedIn) {
      setSavedIds((prev) =>
        prev.includes(workerProfileId)
          ? prev.filter((id) => id !== workerProfileId)
          : [...prev, workerProfileId]
      );
      return;
    }
    try {
      const res = await fetch('/api/saved-workers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workerProfileId }),
      });
      if (res.ok) {
        const data = await res.json();
        setSavedIds(data.savedIds);
      }
    } catch {
      // Keep UI state safely if offline
    }
  }

  function toggleCompare(workerProfileId: string) {
    setCompareIds((prev) => {
      if (prev.includes(workerProfileId)) {
        return prev.filter((id) => id !== workerProfileId);
      }
      if (prev.length >= COMPARE_MAX_WORKERS) {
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
        .filter((w): w is WorkerWithDistance => Boolean(w)),
    [recentWorkerIds, initialWorkers]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 pb-28 sm:px-6">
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
                  aria-label="Search workers by keyword or natural language"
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

            {showFilters && (
              <WorkerFilterPanel
                pincode={pincode}
                onPincodeChange={setPincode}
                minExp={minExp}
                onMinExpChange={setMinExp}
                availability={availability}
                onAvailabilityChange={setAvailability}
                verification={verification}
                onVerificationChange={setVerification}
                maxWage={maxWage}
                onMaxWageChange={setMaxWage}
                minRating={minRating}
                onMinRatingChange={setMinRating}
                language={language}
                onLanguageChange={setLanguage}
                radiusKm={radiusKm}
                onRadiusKmChange={setRadiusKm}
                hasPortfolio={hasPortfolio}
                onTogglePortfolio={() => setHasPortfolio(!hasPortfolio)}
                hasOwnTools={hasOwnTools}
                onToggleTools={() => setHasOwnTools(!hasOwnTools)}
                hasOwnTransport={hasOwnTransport}
                onToggleTransport={() => setHasOwnTransport(!hasOwnTransport)}
                savedOnly={savedOnly}
                savedCount={savedIds.length}
                onToggleSavedOnly={() => setSavedOnly(!savedOnly)}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
              <span className="font-bold text-secondary">
                Showing {filteredWorkers.length} skilled worker(s)
              </span>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-muted-foreground">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as DiscoverSortMode)}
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

      {viewMode === 'map' ? (
        <div className="space-y-4">
          <ErrorBoundary title="Map View Unavailable">
            <WorkerMap workers={filteredWorkers} userLocation={userLocation} />
          </ErrorBoundary>
          <section
            aria-label="Keyboard-accessible map worker list"
            className="rounded-2xl border bg-card p-4"
          >
            <h2 className="text-sm font-bold text-secondary">
              Map Directory ({filteredWorkers.length} workers — keyboard accessible)
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {filteredWorkers.slice(0, 12).map((w) => (
                <li key={w.id}>
                  <Link
                    href={`/worker/${w.worker_id}`}
                    className="flex min-h-[44px] items-center justify-between rounded-xl border bg-background px-3 py-2 text-xs font-semibold hover:border-primary hover:bg-muted/50"
                  >
                    <span className="truncate text-secondary">
                      {w.full_name} • {w.occupation_en}
                    </span>
                    <span className="shrink-0 pl-2 text-emerald-700">
                      {w.area}, {w.city}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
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
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredWorkers.slice(0, visibleCount).map((w) => (
              <WorkerDirectoryCard
                key={w.id}
                worker={w}
                locale={locale}
                isSaved={savedIds.includes(w.id)}
                isCompared={compareIds.includes(w.id)}
                onToggleSave={toggleSave}
                onToggleCompare={toggleCompare}
              />
            ))}
          </div>
          {filteredWorkers.length > visibleCount && (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => setVisibleCount((c) => c + DISCOVERY_PAGE_SIZE)}
              >
                Show More Workers ({filteredWorkers.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </div>
      )}

      <WorkerCompareTray
        compareWorkers={compareWorkers}
        compareOpen={compareOpen}
        onOpenChange={setCompareOpen}
        onRemoveWorker={toggleCompare}
        onClear={() => setCompareIds([])}
      />
    </div>
  );
}
