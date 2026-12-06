'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Camera, Plus, Send, Sparkles, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { OCCUPATIONS_SEED } from '@/data/seed';
import { processAndCompressMedia } from '@/lib/client/media-utils';
import { formatINR } from '@/lib/utils';
import type { LanguageCode, UrgencyLevel } from '@/types/domain';

export function PostJobForm({ defaultCity = 'Pune' }: { defaultCity?: string }) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [occSlug, setOccSlug] = useState('electrician');
  const [skills, setSkills] = useState<string[]>(['Wiring', 'MCB Panel']);
  const [skillInput, setSkillInput] = useState('');
  const [description, setDescription] = useState('');
  const [workersNeeded, setWorkersNeeded] = useState(1);
  const [city, setCity] = useState(defaultCity);
  const [area, setArea] = useState('Kothrud');
  const [pincode, setPincode] = useState('411038');
  const [budgetType, setBudgetType] = useState<'fixed' | 'range' | 'per_day'>('per_day');
  const [budgetMin, setBudgetMin] = useState('850');
  const [budgetMax, setBudgetMax] = useState('1100');
  const [durationLabel, setDurationLabel] = useState('3 days');
  const [startDate, setStartDate] = useState('2026-12-08');
  const [urgency, setUrgency] = useState<UrgencyLevel>('normal');
  const [prefLang, setPrefLang] = useState<LanguageCode>('hi');
  const [sitePhotos, setSitePhotos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plainNeed, setPlainNeed] = useState('');
  const [aiDrafting, setAiDrafting] = useState(false);
  const [aiDraftNotice, setAiDraftNotice] = useState<string | null>(null);

  async function handleAiJobAssist() {
    if (!plainNeed.trim()) return;
    setAiDrafting(true);
    setAiDraftNotice(null);
    try {
      const res = await fetch('/api/ai/job-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plainDescription: plainNeed, cityHint: city }),
      });
      if (res.ok) {
        const data = await res.json();
        const d = data.draft;
        setTitle(d.title);
        setOccSlug(d.occupation_slug);
        setSkills(d.required_skills ?? []);
        setDescription(d.description);
        setWorkersNeeded(d.workers_needed ?? 1);
        setCity(d.city || city);
        setBudgetType(d.budget_type);
        setBudgetMin(String(d.budget_min_inr));
        setBudgetMax(String(d.budget_max_inr));
        setDurationLabel(d.duration_label);
        setUrgency(d.urgency);
        setAiDraftNotice(`AI Suggested (${data.provider}) — review & edit fields before publishing.`);
      } else {
        setAiDraftNotice('AI Job-Assist could not parse right now — please fill fields below.');
      }
    } catch {
      setAiDraftNotice('Network offline — please fill the job form directly below.');
    } finally {
      setAiDrafting(false);
    }
  }

  const selectedOcc = useMemo(
    () => OCCUPATIONS_SEED.find((o) => o.slug === occSlug) ?? OCCUPATIONS_SEED[0]!,
    [occSlug]
  );

  const isBelowBenchmark =
    budgetType === 'per_day' && Number(budgetMin) > 0 && Number(budgetMin) < selectedOcc.min_daily_wage_inr;

  async function handleSitePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await processAndCompressMedia(file);
      if (processed.mediaKind === 'image') {
        setSitePhotos((prev) => [...prev.slice(0, 3), processed.dataUrl]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process photo');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          occupation_slug: occSlug,
          required_skills: skills,
          description,
          workers_needed: Number(workersNeeded) || 1,
          city,
          area,
          pincode,
          budget_type: budgetType,
          budget_min_inr: Number(budgetMin),
          budget_max_inr: Number(budgetMax) || Number(budgetMin),
          duration_label: durationLabel,
          start_date: startDate,
          urgency,
          preferred_language: prefLang,
          site_photo_urls: sitePhotos,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not publish job');
        return;
      }
      router.push(`/jobs/${data.job.id}`);
      router.refresh();
    } catch {
      setError('Network error while posting job. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl text-secondary">Post a Work Requirement</CardTitle>
        <CardDescription>
          Hire an individual tradesperson or build a multi-worker crew for your project site.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-6 space-y-3 rounded-2xl border-2 border-saffron-200 bg-saffron-50/50 p-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-secondary">
            <Sparkles className="h-4 w-4 text-primary" />
            AI Job-Assist — Describe your need in plain words (English / Hinglish / Hindi / Marathi)
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={plainNeed}
              onChange={(e) => setPlainNeed(e.target.value)}
              placeholder='e.g. "2BHK bathroom mein pipe leak hai aur geyser lagwana hai Kothrud Pune"'
              className="flex-1 bg-card"
            />
            <Button
              type="button"
              variant="secondary"
              disabled={aiDrafting || !plainNeed.trim()}
              onClick={handleAiJobAssist}
            >
              <Sparkles className="h-4 w-4" />
              {aiDrafting ? 'Structuring...' : 'Draft with AI'}
            </Button>
          </div>
          {aiDraftNotice && (
            <Badge variant="saffron">{aiDraftNotice}</Badge>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="j-title">Job Title</Label>
              <Input
                id="j-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 2BHK Bathroom Plumbing & Concealed Diverter"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="j-occ">Required Trade</Label>
              <select
                id="j-occ"
                value={occSlug}
                onChange={(e) => setOccSlug(e.target.value)}
                className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-base"
              >
                {OCCUPATIONS_SEED.map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.name_en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="j-skill">Required Skills</Label>
            <div className="flex gap-2">
              <Input
                id="j-skill"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                placeholder="Add skill e.g. CPVC Fitting"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (skillInput.trim()) {
                      setSkills([...skills, skillInput.trim()]);
                      setSkillInput('');
                    }
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (skillInput.trim()) {
                    setSkills([...skills, skillInput.trim()]);
                    setSkillInput('');
                  }
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <Badge key={s} variant="secondary" className="gap-1">
                  {s}
                  <button
                    type="button"
                    onClick={() => setSkills(skills.filter((item) => item !== s))}
                    aria-label={`Remove ${s}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="j-desc">Site Scope & Requirements</Label>
            <Textarea
              id="j-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe exact scope, tools/material availability, and site timings..."
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="j-workers">Workers Needed</Label>
              <Input
                id="j-workers"
                type="number"
                min={1}
                max={200}
                value={workersNeeded}
                onChange={(e) => setWorkersNeeded(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="j-city">City</Label>
              <Input id="j-city" value={city} onChange={(e) => setCity(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="j-area">Area</Label>
              <Input id="j-area" value={area} onChange={(e) => setArea(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="j-pin">Pincode</Label>
              <Input
                id="j-pin"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                maxLength={6}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="j-btype">Budget Model</Label>
              <select
                id="j-btype"
                value={budgetType}
                onChange={(e) => setBudgetType(e.target.value as 'fixed' | 'range' | 'per_day')}
                className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-base"
              >
                <option value="per_day">Per Day Rate (₹/day)</option>
                <option value="range">Total Estimate Range (₹)</option>
                <option value="fixed">Fixed Contract (₹)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="j-bmin">Min Budget (₹)</Label>
              <Input
                id="j-bmin"
                type="number"
                value={budgetMin}
                onChange={(e) => setBudgetMin(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="j-bmax">Max Budget (₹)</Label>
              <Input
                id="j-bmax"
                type="number"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                required
              />
            </div>
          </div>

          {isBelowBenchmark ? (
            <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Fair-Wage Notice: Minimum market benchmark for {selectedOcc.name_en} is{' '}
              {formatINR(selectedOcc.min_daily_wage_inr)}/day. Higher fair rates attract Level 3
              workers faster.
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
              Benchmark for {selectedOcc.name_en}: {formatINR(selectedOcc.min_daily_wage_inr)}–
              {formatINR(selectedOcc.recommended_daily_wage_inr)}/day
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="j-dur">Duration</Label>
              <Input
                id="j-dur"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="j-start">Start Date</Label>
              <Input
                id="j-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="j-urg">Urgency</Label>
              <select
                id="j-urg"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-base"
              >
                <option value="normal">Normal</option>
                <option value="urgent">Urgent (48 hrs)</option>
                <option value="today">Need Today</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="j-lang">Preferred Language</Label>
              <select
                id="j-lang"
                value={prefLang}
                onChange={(e) => setPrefLang(e.target.value as LanguageCode)}
                className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-base"
              >
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="mr">Marathi (मराठी)</option>
                <option value="en">English</option>
                <option value="kn">Kannada</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Optional Site Photos ({sitePhotos.length}/4)</Label>
            <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed px-4 text-xs font-bold hover:bg-muted">
              <Camera className="h-4 w-4" />
              <span>Attach Site Photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleSitePhoto}
                className="sr-only"
              />
            </label>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            <Send className="h-4 w-4" />
            {submitting ? 'Publishing Job...' : 'Publish Job to Local Workers'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
