'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Mic, MicOff, Sparkles, Volume2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { OCCUPATIONS_SEED } from '@/data/seed';
import type { LanguageCode } from '@/types/domain';

interface ExtractedProfile {
  full_name: string;
  occupation_slug: string;
  years_experience: number;
  city: string;
  area: string;
  skills: string[];
  expected_wage_min: number;
  expected_wage_max: number;
  languages_spoken: LanguageCode[];
  bio: string;
}

const SAMPLE_PROMPTS = [
  {
    label: 'Hindi Sample (Electrician)',
    lang: 'hi' as const,
    text: 'Mera naam Ramesh Kamble hai. Main Pune ke Kothrud mein 9 saal se electrician hoon. House wiring, MCB panel aur inverter ka kaam karta hoon. Din ka 900 rupay chahiye.',
  },
  {
    label: 'Marathi Sample (Mason)',
    lang: 'mr' as const,
    text: 'Maza naav Suresh Yadav. Mi Pune Wakad madhe 12 varshapasun gavandi aahe. Brick wall, plaster ani waterproof kaam karto. 950 rupaye roz.',
  },
];

export function VoiceOnboardClient({
  defaultName,
  defaultCity,
}: {
  defaultName: string;
  defaultCity: string;
}) {
  const router = useRouter();
  const [speechLang, setSpeechLang] = useState<'hi-IN' | 'mr-IN' | 'en-IN'>('hi-IN');
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [provider, setProvider] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ExtractedProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState(false);

  function startSpeechRecognition() {
    setError(null);
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError(
        'Browser speech recognition unavailable here. Type or tap a sample Hindi/Marathi voice script below.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = speechLang;
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (e) => {
        const spoken = e.results[0]?.[0]?.transcript ?? '';
        setTranscript((prev) => `${prev} ${spoken}`.trim());
      };
      rec.onerror = () => {
        setListening(false);
        setError('Could not capture voice — please speak clearly or type below.');
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      setError('Microphone permission unavailable.');
    }
  }

  function speakBack(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = speechLang;
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  }

  async function handleExtract() {
    if (!transcript.trim()) {
      setError('Please speak or type your work introduction first.');
      return;
    }
    setError(null);
    setExtracting(true);
    try {
      const uiLang = speechLang.startsWith('mr') ? 'mr' : speechLang.startsWith('hi') ? 'hi' : 'en';
      const res = await fetch('/api/ai/voice-onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript, uiLang }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Extraction failed');
        return;
      }
      const next: ExtractedProfile = {
        ...data.extracted,
        full_name: data.extracted.full_name || defaultName,
        city: data.extracted.city || defaultCity,
      };
      setExtracted(next);
      setProvider(data.provider);
      const occ = OCCUPATIONS_SEED.find((o) => o.slug === next.occupation_slug);
      speakBack(
        `Profile ready for ${next.full_name}, ${occ?.name_en ?? next.occupation_slug}, ${next.years_experience} years experience in ${next.city}. Please review and save.`
      );
    } finally {
      setExtracting(false);
    }
  }

  async function handleConfirmSave(e: React.FormEvent) {
    e.preventDefault();
    if (!extracted) return;
    setSaving(true);
    try {
      const res = await fetch('/api/workers/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: extracted.full_name || defaultName,
          occupation_slug: extracted.occupation_slug,
          skills: extracted.skills,
          specialisations: [],
          years_experience: extracted.years_experience,
          languages_spoken: extracted.languages_spoken,
          city: extracted.city,
          area: extracted.area || 'Central',
          pincode: '411038',
          service_radius_km: 15,
          availability: 'available_now',
          preferred_work_types: ['daily_wage', 'per_project'],
          expected_wage_min: extracted.expected_wage_min,
          expected_wage_max: extracted.expected_wage_max,
          wage_unit: 'per_day',
          tools_owned: [],
          has_own_transport: false,
          show_phone_public: false,
          show_exact_location: false,
          bio: extracted.bio,
        }),
      });
      if (res.ok) {
        setSavedOk(true);
        setTimeout(() => {
          router.push('/dashboard');
          router.refresh();
        }, 900);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <Badge variant="saffron" className="gap-1">
          <Sparkles className="h-3.5 w-3.5" />
          Voice-First Onboarding (Hindi / Marathi / English)
        </Badge>
        <h1 className="mt-2 text-2xl font-extrabold text-secondary sm:text-3xl">
          Create Your Profile Just By Speaking
        </h1>
        <p className="text-sm text-muted-foreground">
          Speak in your language (&ldquo;Main Pune mein 8 saal se plumber hoon…&rdquo;) and
          KAAM-SETU AI prepares your full profile for confirmation.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">1. Choose Language & Speak</CardTitle>
          <CardDescription>
            Tap the microphone button and introduce your name, trade, years of experience, city,
            and expected daily wage.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              {[
                { code: 'hi-IN' as const, label: 'हिन्दी (Hindi)' },
                { code: 'mr-IN' as const, label: 'मराठी (Marathi)' },
                { code: 'en-IN' as const, label: 'English (India)' },
              ].map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setSpeechLang(l.code)}
                  className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-bold ${
                    speechLang === l.code
                      ? 'border-secondary bg-secondary text-white'
                      : 'bg-card hover:bg-muted'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <Button
              type="button"
              size="lg"
              variant={listening ? 'destructive' : 'default'}
              onClick={startSpeechRecognition}
            >
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              {listening ? 'Listening...' : 'Tap to Speak'}
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-muted-foreground">Quick test samples:</span>
            {SAMPLE_PROMPTS.map((sp) => (
              <button
                key={sp.label}
                type="button"
                onClick={() => setTranscript(sp.text)}
                className="rounded-lg border bg-muted/50 px-2.5 py-1 font-semibold hover:bg-saffron-50"
              >
                {sp.label}
              </button>
            ))}
          </div>

          <Textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Your spoken text appears here (or type in Hindi/Marathi/Hinglish/English)..."
          />

          {error && <p className="text-xs font-semibold text-amber-800">{error}</p>}

          <Button type="button" size="lg" onClick={handleExtract} disabled={extracting}>
            <Sparkles className="h-4 w-4" />
            {extracting ? 'Understanding Your Skills...' : 'Extract Profile with AI'}
          </Button>
        </CardContent>
      </Card>

      {/* AI Suggested Review Screen */}
      {extracted && (
        <Card className="border-2 border-primary/40">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg text-secondary">
                  2. Review & Confirm Profile
                </CardTitle>
                <Badge variant="saffron">AI Suggested ({provider})</Badge>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  speakBack(
                    `${extracted.full_name}, ${extracted.occupation_slug}, ${extracted.years_experience} years experience in ${extracted.city}. Daily wage ${extracted.expected_wage_min} rupees.`
                  )
                }
              >
                <Volume2 className="h-4 w-4" />
                Read Aloud
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleConfirmSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="vo-name">Full Name</Label>
                  <Input
                    id="vo-name"
                    value={extracted.full_name}
                    onChange={(e) => setExtracted({ ...extracted, full_name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="vo-occ">Occupation</Label>
                  <select
                    id="vo-occ"
                    value={extracted.occupation_slug}
                    onChange={(e) =>
                      setExtracted({ ...extracted, occupation_slug: e.target.value })
                    }
                    className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm font-semibold"
                  >
                    {OCCUPATIONS_SEED.map((o) => (
                      <option key={o.slug} value={o.slug}>
                        {o.name_en}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="vo-exp">Experience (Years)</Label>
                  <Input
                    id="vo-exp"
                    type="number"
                    value={extracted.years_experience}
                    onChange={(e) =>
                      setExtracted({ ...extracted, years_experience: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="vo-city">City</Label>
                  <Input
                    id="vo-city"
                    value={extracted.city}
                    onChange={(e) => setExtracted({ ...extracted, city: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="vo-area">Area</Label>
                  <Input
                    id="vo-area"
                    value={extracted.area}
                    onChange={(e) => setExtracted({ ...extracted, area: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="vo-wage">Expected Min Daily Wage (₹)</Label>
                  <Input
                    id="vo-wage"
                    type="number"
                    value={extracted.expected_wage_min}
                    onChange={(e) =>
                      setExtracted({ ...extracted, expected_wage_min: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-sm font-semibold text-foreground">Detected Skills</span>
                <div className="flex flex-wrap gap-1.5">
                  {extracted.skills.map((s) => (
                    <Badge key={s} variant="secondary">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="vo-bio">Bio Summary</Label>
                <Textarea
                  id="vo-bio"
                  value={extracted.bio}
                  onChange={(e) => setExtracted({ ...extracted, bio: e.target.value })}
                />
              </div>

              {savedOk && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4" />
                  Profile confirmed & saved! Redirecting to dashboard...
                </div>
              )}

              <Button type="submit" size="lg" variant="success" className="w-full" disabled={saving}>
                <CheckCircle2 className="h-4 w-4" />
                {saving ? 'Saving...' : 'Confirm & Publish My Profile'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
