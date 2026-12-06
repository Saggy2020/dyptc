'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Camera,
  CheckCircle2,
  MapPin,
  Plus,
  Save,
  Shield,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { WorkerIdBadge } from '@/components/kaamsetu/trust-badges';
import { OCCUPATIONS_SEED } from '@/data/seed';
import { processAndCompressMedia } from '@/lib/client/media-utils';
import { computeProfileCompleteness, formatINR } from '@/lib/utils';
import type {
  AvailabilityStatus,
  LanguageCode,
  WageUnit,
  WorkType,
  WorkerSeed,
} from '@/types/domain';

interface WorkerProfileEditorProps {
  initialWorker: WorkerSeed;
}

const LANG_OPTIONS: Array<{ code: LanguageCode; label: string }> = [
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'en', label: 'English' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
];

const WORK_TYPE_OPTIONS: Array<{ id: WorkType; label: string }> = [
  { id: 'daily_wage', label: 'Daily Wage' },
  { id: 'per_project', label: 'Per Project' },
  { id: 'contract', label: 'Contract' },
  { id: 'long_term', label: 'Long-Term' },
];

export function WorkerProfileEditor({ initialWorker }: WorkerProfileEditorProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialWorker.full_name);
  const [avatarUrl, setAvatarUrl] = useState(initialWorker.avatar_url);
  const [age, setAge] = useState(initialWorker.age ? String(initialWorker.age) : '');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>(
    initialWorker.gender ?? 'male'
  );
  const [occupationSlug, setOccupationSlug] = useState(initialWorker.occupation_slug);
  const [customOccupation, setCustomOccupation] = useState('');
  const [skills, setSkills] = useState<string[]>(initialWorker.skills);
  const [skillInput, setSkillInput] = useState('');
  const [specialisations, setSpecialisations] = useState<string[]>(
    initialWorker.specialisations
  );
  const [specInput, setSpecInput] = useState('');
  const [yearsExp, setYearsExp] = useState(String(initialWorker.years_experience));
  const [languages, setLanguages] = useState<LanguageCode[]>(initialWorker.languages_spoken);
  const [city, setCity] = useState(initialWorker.city);
  const [area, setArea] = useState(initialWorker.area);
  const [pincode, setPincode] = useState(initialWorker.pincode);
  const [latitude, setLatitude] = useState<number>(initialWorker.latitude);
  const [longitude, setLongitude] = useState<number>(initialWorker.longitude);
  const [serviceRadiusKm, setServiceRadiusKm] = useState(initialWorker.service_radius_km);
  const [availability, setAvailability] = useState<AvailabilityStatus>(initialWorker.availability);
  const [availableFromDate, setAvailableFromDate] = useState(
    initialWorker.available_from_date ?? ''
  );
  const [preferredWorkTypes, setPreferredWorkTypes] = useState<WorkType[]>(
    initialWorker.preferred_work_types
  );
  const [wageMin, setWageMin] = useState(String(initialWorker.expected_wage_min));
  const [wageMax, setWageMax] = useState(String(initialWorker.expected_wage_max));
  const [wageUnit, setWageUnit] = useState<WageUnit>(initialWorker.wage_unit);
  const [toolsOwned, setToolsOwned] = useState<string[]>(initialWorker.tools_owned);
  const [toolInput, setToolInput] = useState('');
  const [hasOwnTransport, setHasOwnTransport] = useState(initialWorker.has_own_transport);
  const [phone, setPhone] = useState(initialWorker.phone);
  const [showPhonePublic, setShowPhonePublic] = useState(initialWorker.show_phone_public);
  const [showExactLocation, setShowExactLocation] = useState(initialWorker.show_exact_location);
  const [bio, setBio] = useState(initialWorker.bio);

  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const selectedOcc = useMemo(
    () => OCCUPATIONS_SEED.find((o) => o.slug === occupationSlug) ?? OCCUPATIONS_SEED[0]!,
    [occupationSlug]
  );

  const liveCompleteness = useMemo(
    () =>
      computeProfileCompleteness({
        hasPhoto: Boolean(avatarUrl),
        hasBio: bio.trim().length >= 15,
        skillsCount: skills.length,
        hasLocation: Boolean(city.trim() && area.trim() && /^\d{6}$/.test(pincode)),
        hasWage: Number(wageMin) > 0,
        hasToolsOrTransport: toolsOwned.length > 0 || hasOwnTransport,
        portfolioCount: initialWorker.portfolio_count,
        verificationLevel: initialWorker.verification_level,
      }),
    [
      avatarUrl,
      bio,
      skills.length,
      city,
      area,
      pincode,
      wageMin,
      toolsOwned.length,
      hasOwnTransport,
      initialWorker.portfolio_count,
      initialWorker.verification_level,
    ]
  );

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await processAndCompressMedia(file);
      if (processed.mediaKind === 'image') {
        setAvatarUrl(processed.dataUrl);
      }
    } catch (err) {
      setMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to process photo',
      });
    }
  }

  function handleDetectGps() {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation not supported in this browser.');
      return;
    }
    setGpsStatus('Detecting GPS coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(5)));
        setLongitude(Number(pos.coords.longitude.toFixed(5)));
        setGpsStatus(
          `GPS locked: ${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`
        );
      },
      () => {
        setGpsStatus('Permission denied — using city area coordinates.');
      },
      { timeout: 6000 }
    );
  }

  function addTag(value: string, list: string[], setter: (next: string[]) => void, clear: () => void) {
    const trimmed = value.trim();
    if (!trimmed || list.includes(trimmed)) {
      clear();
      return;
    }
    setter([...list, trimmed]);
    clear();
  }

  function toggleLang(code: LanguageCode) {
    if (languages.includes(code)) {
      if (languages.length > 1) setLanguages(languages.filter((l) => l !== code));
    } else {
      setLanguages([...languages, code]);
    }
  }

  function toggleWorkType(wt: WorkType) {
    if (preferredWorkTypes.includes(wt)) {
      if (preferredWorkTypes.length > 1) {
        setPreferredWorkTypes(preferredWorkTypes.filter((w) => w !== wt));
      }
    } else {
      setPreferredWorkTypes([...preferredWorkTypes, wt]);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    try {
      const res = await fetch('/api/workers/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          avatar_url: avatarUrl,
          age: age ? Number(age) : undefined,
          gender,
          occupation_slug: occupationSlug === 'custom' ? 'mason' : occupationSlug,
          custom_occupation: occupationSlug === 'custom' ? customOccupation : undefined,
          skills,
          specialisations,
          years_experience: Number(yearsExp) || 0,
          languages_spoken: languages,
          city,
          area,
          pincode,
          latitude,
          longitude,
          service_radius_km: serviceRadiusKm,
          availability,
          available_from_date: availableFromDate || undefined,
          preferred_work_types: preferredWorkTypes,
          expected_wage_min: Number(wageMin) || 600,
          expected_wage_max: Number(wageMax) || Number(wageMin) || 900,
          wage_unit: wageUnit,
          tools_owned: toolsOwned,
          has_own_transport: hasOwnTransport,
          phone,
          show_phone_public: showPhonePublic,
          show_exact_location: showExactLocation,
          bio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: 'err', text: data.error ?? 'Could not save profile' });
        return;
      }
      setMessage({
        type: 'ok',
        text: 'Digital profile saved! Your public Worker ID card is now updated.',
      });
      router.refresh();
    } catch {
      setMessage({ type: 'err', text: 'Network error while saving profile.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Live Completeness Banner */}
      <Card className="border-2 border-saffron-200 bg-saffron-50/50">
        <CardContent className="pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-secondary">
                  Profile Completeness: {liveCompleteness.percentage}%
                </span>
                <WorkerIdBadge workerId={initialWorker.worker_id} />
              </div>
              <Progress value={liveCompleteness.percentage} className="mt-2 w-64 max-w-full" />
            </div>
            <div className="space-y-1 text-xs text-muted-foreground">
              {liveCompleteness.nudges.slice(0, 2).map((n) => (
                <div key={n} className="flex items-center gap-1.5 font-medium text-saffron-700">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  {n}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Basic Identity & Occupation */}
      <Card>
        <CardHeader>
          <CardTitle>1. Digital Identity & Trade</CardTitle>
          <CardDescription>
            Clear photo, primary trade, and skills help customers trust and find you faster.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center gap-4">
            <Image
              src={avatarUrl}
              alt={fullName}
              width={80}
              height={80}
              unoptimized
              className="h-20 w-20 rounded-2xl border-2 border-saffron-400 object-cover"
            />
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-primary/50 bg-saffron-50 px-4 py-2 text-sm font-bold text-saffron-700 hover:bg-saffron-100">
              <Camera className="h-4 w-4" />
              <span>Upload / Change Photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="sr-only"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="w-fullname">Full Name</Label>
              <Input
                id="w-fullname"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="w-age">Age (Optional)</Label>
              <Input
                id="w-age"
                type="number"
                min={18}
                max={80}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="32"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="w-gender">Gender (Optional)</Label>
              <select
                id="w-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-base"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="w-occ">Primary Occupation</Label>
              <select
                id="w-occ"
                value={occupationSlug}
                onChange={(e) => setOccupationSlug(e.target.value)}
                className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-base"
              >
                {OCCUPATIONS_SEED.map((o) => (
                  <option key={o.slug} value={o.slug}>
                    {o.name_en} ({o.name_hi})
                  </option>
                ))}
                <option value="custom">Other / Custom Trade</option>
              </select>
            </div>

            {occupationSlug === 'custom' ? (
              <div className="space-y-1.5">
                <Label htmlFor="w-custom-occ">Custom Occupation Name</Label>
                <Input
                  id="w-custom-occ"
                  value={customOccupation}
                  onChange={(e) => setCustomOccupation(e.target.value)}
                  placeholder="e.g. Solar Technician"
                  required
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="w-exp">Years of Experience</Label>
                <Input
                  id="w-exp"
                  type="number"
                  step="0.5"
                  min={0}
                  max={60}
                  value={yearsExp}
                  onChange={(e) => setYearsExp(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Skills & Specialisations */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="w-skills-add">Secondary Skills (Tags)</Label>
              <div className="flex gap-2">
                <Input
                  id="w-skills-add"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  placeholder="e.g. MCB Panel, Inverter"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag(skillInput, skills, setSkills, () => setSkillInput(''));
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  aria-label="Add skill"
                  onClick={() => addTag(skillInput, skills, setSkills, () => setSkillInput(''))}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <Badge key={s} variant="secondary" className="gap-1 py-1">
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

            <div className="space-y-2">
              <Label htmlFor="w-spec-add">Specialisations</Label>
              <div className="flex gap-2">
                <Input
                  id="w-spec-add"
                  value={specInput}
                  onChange={(e) => setSpecInput(e.target.value)}
                  placeholder="e.g. Concealed Wiring"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag(specInput, specialisations, setSpecialisations, () =>
                        setSpecInput('')
                      );
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  aria-label="Add specialisation"
                  onClick={() =>
                    addTag(specInput, specialisations, setSpecialisations, () => setSpecInput(''))
                  }
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {specialisations.map((s) => (
                  <Badge key={s} variant="saffron" className="gap-1 py-1">
                    {s}
                    <button
                      type="button"
                      onClick={() =>
                        setSpecialisations(specialisations.filter((item) => item !== s))
                      }
                      aria-label={`Remove ${s}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span id="w-langs-label" className="block text-sm font-semibold text-foreground">
              Languages Spoken
            </span>
            <div role="group" aria-labelledby="w-langs-label" className="flex flex-wrap gap-2">
              {LANG_OPTIONS.map((l) => {
                const active = languages.includes(l.code);
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => toggleLang(l.code)}
                    className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? 'border-secondary bg-secondary text-secondary-foreground'
                        : 'bg-card text-foreground hover:bg-muted'
                    }`}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="w-bio">Short Bio (Experience & Work Quality)</Label>
            <Textarea
              id="w-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Describe your trade experience, types of sites completed, and safety habits..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Location, Availability & Wage */}
      <Card>
        <CardHeader>
          <CardTitle>2. Service Area, Availability & Fair Rate</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="w-city">City</Label>
              <Input
                id="w-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="w-area">Area / Locality</Label>
              <Input
                id="w-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="w-pin">6-Digit Pincode</Label>
              <Input
                id="w-pin"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                maxLength={6}
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/40 p-3">
            <div className="text-xs">
              <div className="font-bold text-secondary">
                Service Radius: {serviceRadiusKm} km around {area}, {city}
              </div>
              <div className="text-muted-foreground">
                {gpsStatus || `Coordinates: ${latitude.toFixed(3)}, ${longitude.toFixed(3)}`}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={3}
                max={60}
                value={serviceRadiusKm}
                onChange={(e) => setServiceRadiusKm(Number(e.target.value))}
                aria-label="Service radius in km"
              />
              <Button type="button" variant="outline" size="sm" onClick={handleDetectGps}>
                <MapPin className="h-4 w-4 text-primary" />
                Use GPS
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="w-avail">Availability</Label>
              <select
                id="w-avail"
                value={availability}
                onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)}
                className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-base"
              >
                <option value="available_now">Available Now</option>
                <option value="available_from_date">Available From Specific Date</option>
                <option value="busy">Currently Busy on Project</option>
              </select>
            </div>
            {availability === 'available_from_date' && (
              <div className="space-y-1.5">
                <Label htmlFor="w-avail-date">Available From Date</Label>
                <Input
                  id="w-avail-date"
                  type="date"
                  value={availableFromDate}
                  onChange={(e) => setAvailableFromDate(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <span id="w-worktype-label" className="block text-sm font-semibold text-foreground">
              Preferred Work Type
            </span>
            <div role="group" aria-labelledby="w-worktype-label" className="flex flex-wrap gap-2">
              {WORK_TYPE_OPTIONS.map((wt) => {
                const active = preferredWorkTypes.includes(wt.id);
                return (
                  <button
                    key={wt.id}
                    type="button"
                    onClick={() => toggleWorkType(wt.id)}
                    className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      active
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'bg-card hover:bg-muted'
                    }`}
                  >
                    {wt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="w-wmin">Min Expected Rate (₹)</Label>
              <Input
                id="w-wmin"
                type="number"
                value={wageMin}
                onChange={(e) => setWageMin(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="w-wmax">Max Expected Rate (₹)</Label>
              <Input
                id="w-wmax"
                type="number"
                value={wageMax}
                onChange={(e) => setWageMax(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="w-wunit">Rate Unit</Label>
              <select
                id="w-wunit"
                value={wageUnit}
                onChange={(e) => setWageUnit(e.target.value as WageUnit)}
                className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-base"
              >
                <option value="per_day">Per Day</option>
                <option value="per_hour">Per Hour</option>
                <option value="per_project">Per Project</option>
                <option value="per_month">Per Month</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
            Fair Benchmark for {selectedOcc.name_en}: Minimum{' '}
            {formatINR(selectedOcc.min_daily_wage_inr)}/day • Recommended{' '}
            {formatINR(selectedOcc.recommended_daily_wage_inr)}/day
          </div>
        </CardContent>
      </Card>

      {/* Tools, Transport & Privacy */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-secondary" />
            3. Tools, Transport & Privacy Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="w-tools-add">Tools Owned</Label>
            <div className="flex gap-2">
              <Input
                id="w-tools-add"
                value={toolInput}
                onChange={(e) => setToolInput(e.target.value)}
                placeholder="e.g. Bosch Hammer Drill, Fluke Multimeter"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag(toolInput, toolsOwned, setToolsOwned, () => setToolInput(''));
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                aria-label="Add tool"
                onClick={() =>
                  addTag(toolInput, toolsOwned, setToolsOwned, () => setToolInput(''))
                }
              >
                <Wrench className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {toolsOwned.map((t) => (
                <Badge key={t} variant="outline" className="gap-1 py-1">
                  {t}
                  <button
                    type="button"
                    onClick={() => setToolsOwned(toolsOwned.filter((i) => i !== t))}
                    aria-label={`Remove ${t}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="w-phone">Contact Phone / WhatsApp</Label>
            <Input
              id="w-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+919823011223"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label
              htmlFor="w-transport"
              className="flex items-center justify-between gap-2 rounded-xl border p-3 text-sm font-semibold"
            >
              <span>Own Two-Wheeler / Transport</span>
              <Switch
                id="w-transport"
                checked={hasOwnTransport}
                onCheckedChange={setHasOwnTransport}
              />
            </label>
            <label
              htmlFor="w-show-phone"
              className="flex items-center justify-between gap-2 rounded-xl border p-3 text-sm font-semibold"
            >
              <span>Show Phone Publicly</span>
              <Switch
                id="w-show-phone"
                checked={showPhonePublic}
                onCheckedChange={setShowPhonePublic}
              />
            </label>
            <label
              htmlFor="w-show-pin"
              className="flex items-center justify-between gap-2 rounded-xl border p-3 text-sm font-semibold"
            >
              <span>Show Exact Pin (vs Area Only)</span>
              <Switch
                id="w-show-pin"
                checked={showExactLocation}
                onCheckedChange={setShowExactLocation}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      {message && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${
            message.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {message.text}
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? 'Saving Profile...' : 'Save Digital Worker Profile'}
        </Button>
      </div>
    </form>
  );
}
