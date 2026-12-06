'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Film,
  ImagePlus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { BeforeAfterSlider } from '@/components/kaamsetu/before-after-slider';
import { OCCUPATIONS_SEED } from '@/data/seed';
import { processAndCompressMedia, type ProcessedMediaFile } from '@/lib/client/media-utils';
import { formatINR } from '@/lib/utils';
import type { PortfolioProjectSeed } from '@/types/domain';

interface PortfolioManagerProps {
  initialProjects: PortfolioProjectSeed[];
  canEdit: boolean;
  defaultArea?: string;
}

export function PortfolioManager({
  initialProjects,
  canEdit,
  defaultArea = 'Kothrud, Pune',
}: PortfolioManagerProps) {
  const [projects, setProjects] = useState<PortfolioProjectSeed[]>(initialProjects);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [lightboxProject, setLightboxProject] = useState<PortfolioProjectSeed | null>(null);

  // Add project form state
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(OCCUPATIONS_SEED[1].category);
  const [description, setDescription] = useState('');
  const [projectDate, setProjectDate] = useState('2026-12-01');
  const [locationArea, setLocationArea] = useState(defaultArea);
  const [durationLabel, setDurationLabel] = useState('3 days');
  const [approxValue, setApproxValue] = useState('');
  const [materials, setMaterials] = useState('');
  const [clientName, setClientName] = useState('');

  const [afterMedia, setAfterMedia] = useState<ProcessedMediaFile | null>(null);
  const [beforeMedia, setBeforeMedia] = useState<ProcessedMediaFile | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [lastFailedFile, setLastFailedFile] = useState<{
    file: File;
    slot: 'after' | 'before';
  } | null>(null);
  const [formMsg, setFormMsg] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [aiAssisting, setAiAssisting] = useState(false);
  const [aiSuggestedLabel, setAiSuggestedLabel] = useState<string | null>(null);
  const [captionLang, setCaptionLang] = useState<'en' | 'hi' | 'mr'>('en');

  async function handleAiPortfolioAssist() {
    if (!afterMedia || afterMedia.mediaKind !== 'image') {
      setFormMsg({ type: 'err', text: 'Upload a completed work photo first for AI assist.' });
      return;
    }
    setAiAssisting(true);
    setFormMsg(null);
    try {
      const res = await fetch('/api/ai/portfolio-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: afterMedia.dataUrl,
          tradeHint: category,
          targetLang: captionLang,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const sug = data.suggestion;
        setTitle(
          captionLang === 'hi' ? sug.title_hi : captionLang === 'mr' ? sug.title_mr : sug.title
        );
        setCategory(sug.category || category);
        setDescription(
          captionLang === 'hi'
            ? sug.description_hi
            : captionLang === 'mr'
            ? sug.description_mr
            : sug.description
        );
        setMaterials((sug.materials_tools_used ?? []).join(', '));
        setAiSuggestedLabel(`AI Suggested (${data.provider}): ${sug.quality_tag}`);
      }
    } finally {
      setAiAssisting(false);
    }
  }

  const categories = ['all', ...Array.from(new Set(OCCUPATIONS_SEED.map((o) => o.category)))];

  const visibleProjects =
    categoryFilter === 'all'
      ? projects
      : projects.filter((p) => p.category === categoryFilter);

  async function handleFileSelect(file: File | undefined, slot: 'after' | 'before') {
    if (!file) return;
    setFormMsg(null);
    setLastFailedFile(null);
    setUploadProgress(5);
    try {
      const processed = await processAndCompressMedia(file, setUploadProgress);
      if (slot === 'after') setAfterMedia(processed);
      else setBeforeMedia(processed);
      setTimeout(() => setUploadProgress(0), 600);
    } catch (err) {
      setUploadProgress(0);
      setLastFailedFile({ file, slot });
      setFormMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Upload processing failed',
      });
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!afterMedia) {
      setFormMsg({ type: 'err', text: 'Please upload at least one completed work photo or video.' });
      return;
    }
    setSubmitting(true);
    setFormMsg(null);

    const mediaPayload = [];
    if (beforeMedia) {
      mediaPayload.push({
        media_kind: beforeMedia.mediaKind,
        url: beforeMedia.dataUrl,
        is_before_image: true,
        is_after_image: false,
        caption: `Before: ${title}`,
        file_hash_sha256: beforeMedia.sha256,
        has_exif: beforeMedia.hasExif,
      });
    }
    mediaPayload.push({
      media_kind: afterMedia.mediaKind,
      url: afterMedia.dataUrl,
      is_before_image: false,
      is_after_image: true,
      caption: `Completed: ${title}`,
      file_hash_sha256: afterMedia.sha256,
      has_exif: afterMedia.hasExif,
    });

    try {
      const res = await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          description,
          project_date: projectDate,
          location_area: locationArea,
          duration_label: durationLabel,
          approx_value_inr: approxValue ? Number(approxValue) : undefined,
          materials_tools_used: materials
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          client_or_contractor_name: clientName || undefined,
          media: mediaPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormMsg({ type: 'err', text: data.error ?? 'Failed to add portfolio project' });
        return;
      }

      setProjects([data.project, ...projects]);
      setShowAdd(false);
      setTitle('');
      setDescription('');
      setApproxValue('');
      setMaterials('');
      setClientName('');
      setAfterMedia(null);
      setBeforeMedia(null);

      if (data.authenticity?.duplicateFlagged) {
        setFormMsg({
          type: 'warn',
          text: 'Project added, but duplicate image hash was flagged for authenticity review.',
        });
      } else if (data.authenticity?.exifWarning) {
        setFormMsg({
          type: 'warn',
          text: 'Project added! Note: EXIF camera metadata was missing, so it carries a soft review check.',
        });
      } else {
        setFormMsg({ type: 'ok', text: 'Work project added to your verified portfolio!' });
      }
    } catch {
      setFormMsg({ type: 'err', text: 'Network error while saving project.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(projectId: string) {
    const res = await fetch(`/api/portfolio/${projectId}`, { method: 'DELETE' });
    if (res.ok) {
      setProjects(projects.filter((p) => p.id !== projectId));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                categoryFilter === cat
                  ? 'border-secondary bg-secondary text-secondary-foreground'
                  : 'bg-card hover:bg-muted'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        {canEdit && (
          <Button type="button" onClick={() => setShowAdd(!showAdd)}>
            <ImagePlus className="h-4 w-4" />
            {showAdd ? 'Close Uploader' : 'Add Work Project'}
          </Button>
        )}
      </div>

      {formMsg && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
            formMsg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : formMsg.type === 'warn'
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {formMsg.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{formMsg.text}</span>
        </div>
      )}

      {/* Upload & Project Creation Form */}
      {showAdd && canEdit && (
        <Card className="border-2 border-primary/40">
          <CardHeader>
            <CardTitle>Add Completed Work Entry</CardTitle>
            <CardDescription>
              Photos are compressed client-side for low-bandwidth networks and checked with SHA-256
              hash & EXIF metadata safeguards.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 rounded-2xl border-2 border-dashed p-4">
                  <Label className="block">Completed Work Photo / Short Video *</Label>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={(e) => handleFileSelect(e.target.files?.[0], 'after')}
                    className="block w-full text-xs"
                  />
                  {afterMedia && (
                    <div className="space-y-2 text-xs text-emerald-700">
                      <div className="font-bold">
                        Ready ({Math.round(afterMedia.sizeBytes / 1024)} KB) • SHA-256:{' '}
                        {afterMedia.sha256.slice(0, 10)}...
                      </div>
                      {afterMedia.mediaKind === 'image' && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <select
                            value={captionLang}
                            onChange={(e) => setCaptionLang(e.target.value as 'en' | 'hi' | 'mr')}
                            className="rounded-lg border bg-card px-2 py-1 text-xs font-semibold text-foreground"
                          >
                            <option value="en">Caption: English</option>
                            <option value="hi">कैप्शन: हिन्दी</option>
                            <option value="mr">कॅप्शन: मराठी</option>
                          </select>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={aiAssisting}
                            onClick={handleAiPortfolioAssist}
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            {aiAssisting ? 'Analyzing Photo...' : 'AI Auto-Fill Details'}
                          </Button>
                        </div>
                      )}
                      {!afterMedia.hasExif && afterMedia.mediaKind === 'image' && (
                        <div className="text-amber-700">
                          EXIF missing: camera date not embedded (will show soft review notice).
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2 rounded-2xl border-2 border-dashed p-4">
                  <Label className="block">Optional &ldquo;Before&rdquo; Photo (For Slider)</Label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileSelect(e.target.files?.[0], 'before')}
                    className="block w-full text-xs"
                  />
                  {beforeMedia && (
                    <div className="text-xs font-bold text-emerald-700">
                      Before photo paired ({Math.round(beforeMedia.sizeBytes / 1024)} KB)
                    </div>
                  )}
                </div>
              </div>

              {uploadProgress > 0 && (
                <div className="space-y-1">
                  <div className="text-xs font-semibold">Compressing & hashing media...</div>
                  <Progress value={uploadProgress} />
                </div>
              )}

              {aiSuggestedLabel && (
                <div className="flex items-center gap-2 rounded-xl border border-saffron-200 bg-saffron-50 px-3 py-2 text-xs font-bold text-saffron-700">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span>{aiSuggestedLabel} — Review & edit before publishing.</span>
                </div>
              )}

              {lastFailedFile && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleFileSelect(lastFailedFile.file, lastFailedFile.slot)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry Failed Upload
                </Button>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="p-title">Project Title</Label>
                  <Input
                    id="p-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. 3BHK Concealed MCB Panel & Inverter"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-cat">Category</Label>
                  <select
                    id="p-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-base"
                  >
                    {Array.from(new Set(OCCUPATIONS_SEED.map((o) => o.category))).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="p-desc">Work Description</Label>
                <Textarea
                  id="p-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What work was performed, quality steps, and safety measures?"
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="p-date">Completion Date</Label>
                  <Input
                    id="p-date"
                    type="date"
                    value={projectDate}
                    onChange={(e) => setProjectDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-area">Area (No exact address)</Label>
                  <Input
                    id="p-area"
                    value={locationArea}
                    onChange={(e) => setLocationArea(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-dur">Duration</Label>
                  <Input
                    id="p-dur"
                    value={durationLabel}
                    onChange={(e) => setDurationLabel(e.target.value)}
                    placeholder="3 days"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-val">Approx. Value (₹)</Label>
                  <Input
                    id="p-val"
                    type="number"
                    value={approxValue}
                    onChange={(e) => setApproxValue(e.target.value)}
                    placeholder="18500"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="p-mat">Materials / Tools Used (comma-separated)</Label>
                  <Input
                    id="p-mat"
                    value={materials}
                    onChange={(e) => setMaterials(e.target.value)}
                    placeholder="Polycab FRLS, Havells RCCB, Fluke Tester"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-client">Client / Contractor Name (Optional)</Label>
                  <Input
                    id="p-client"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ananya Deshmukh"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Publish Work Project'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Portfolio Grid */}
      {visibleProjects.length === 0 ? (
        <Card className="py-10 text-center">
          <CardContent>
            <p className="text-sm font-semibold text-muted-foreground">
              No portfolio projects match this category yet.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {visibleProjects.map((project) => {
            const beforeImg = project.media.find((m) => m.is_before_image);
            const afterImg =
              project.media.find((m) => m.is_after_image) ?? project.media[0];
            const flagged = project.media.some(
              (m) => m.authenticity_flag !== 'ok' && m.authenticity_flag !== 'reviewed_clear'
            );

            return (
              <Card key={project.id} className="overflow-hidden">
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      variant={
                        project.verification_state === 'admin_verified'
                          ? 'verified'
                          : project.verification_state === 'customer_confirmed'
                          ? 'secondary'
                          : 'warning'
                      }
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {project.verification_state.replace('_', ' ')}
                    </Badge>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{project.location_area}</span>
                      <span>•</span>
                      <span>{project.duration_label}</span>
                    </div>
                  </div>

                  {beforeImg && afterImg && afterImg.media_kind === 'image' ? (
                    <BeforeAfterSlider
                      beforeUrl={beforeImg.url}
                      afterUrl={afterImg.url}
                      altTitle={project.title}
                      heightClass="h-52"
                    />
                  ) : afterImg?.media_kind === 'video' ? (
                    <div className="relative overflow-hidden rounded-2xl border bg-black">
                      <video
                        src={afterImg.url}
                        controls
                        className="h-52 w-full object-contain"
                      />
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        <Film className="h-3 w-3" /> Video
                      </span>
                    </div>
                  ) : (
                    afterImg && (
                      <div className="relative h-52 w-full overflow-hidden rounded-2xl border">
                        <Image
                          src={afterImg.url}
                          alt={project.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    )
                  )}

                  <div>
                    <h3 className="text-base font-extrabold text-secondary">{project.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {project.description}
                    </p>
                  </div>

                  {flagged && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Authenticity check flagged (duplicate hash or missing EXIF)
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    <div className="text-xs font-semibold text-muted-foreground">
                      {project.approx_value_inr
                        ? `Est. ${formatINR(project.approx_value_inr)}`
                        : project.category}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setLightboxProject(project)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </Button>
                      {canEdit && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(project.id)}
                          aria-label={`Delete ${project.title}`}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      <Dialog open={Boolean(lightboxProject)} onOpenChange={() => setLightboxProject(null)}>
        {lightboxProject && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{lightboxProject.title}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {lightboxProject.media.length >= 2 &&
              lightboxProject.media.some((m) => m.is_before_image) ? (
                <BeforeAfterSlider
                  beforeUrl={
                    lightboxProject.media.find((m) => m.is_before_image)!.url
                  }
                  afterUrl={
                    (
                      lightboxProject.media.find((m) => m.is_after_image) ??
                      lightboxProject.media[0]
                    ).url
                  }
                  altTitle={lightboxProject.title}
                  heightClass="h-80"
                />
              ) : (
                lightboxProject.media.map((m) =>
                  m.media_kind === 'video' ? (
                    <video key={m.id} src={m.url} controls className="w-full rounded-xl" />
                  ) : (
                    <div key={m.id} className="relative h-72 w-full overflow-hidden rounded-xl border">
                      <Image
                        src={m.url}
                        alt={m.caption}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  )
                )
              )}
              <p className="text-sm leading-relaxed">{lightboxProject.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {lightboxProject.materials_tools_used.map((m) => (
                  <Badge key={m} variant="secondary">
                    {m}
                  </Badge>
                ))}
              </div>
              <div className="text-xs text-muted-foreground">
                Location: {lightboxProject.location_area} • Duration:{' '}
                {lightboxProject.duration_label}
                {lightboxProject.client_or_contractor_name
                  ? ` • Client: ${lightboxProject.client_or_contractor_name}`
                  : ''}
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
