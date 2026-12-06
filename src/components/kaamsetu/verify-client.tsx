'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Lock, ShieldCheck, Upload } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { VerificationBadge, BharosaScoreBadge } from '@/components/kaamsetu/trust-badges';
import type { IdDocType, VerificationLevel, VerificationSubmissionSeed } from '@/types/domain';

interface VerifyClientProps {
  workerLevel: VerificationLevel;
  bharosaScore: number;
  tips: string[];
  initialSubmissions: VerificationSubmissionSeed[];
}

export function VerifyClient({
  workerLevel,
  bharosaScore,
  tips,
  initialSubmissions,
}: VerifyClientProps) {
  const router = useRouter();
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [targetLevel, setTargetLevel] = useState<'level_2' | 'level_3'>(
    workerLevel === 'level_1' ? 'level_2' : 'level_3'
  );
  const [docType, setDocType] = useState<IdDocType>('aadhaar_last4');
  const [identifier, setIdentifier] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/verifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_level: targetLevel,
          doc_type: docType,
          identifier_input: identifier,
          submitted_notes: notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error ?? 'Submission failed' });
        return;
      }
      setSubmissions([data.submission, ...submissions]);
      setIdentifier('');
      setNotes('');
      setFeedback({
        type: 'ok',
        text: 'Verification submitted to Admin Verifier queue! You will be notified once reviewed.',
      });
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
            Trust & Verification Centre
          </h1>
          <p className="text-sm text-muted-foreground">
            Upgrade from Phone Verified (Level 1) to Government ID (Level 2) and Verified Work
            Portfolio (Level 3).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <VerificationBadge level={workerLevel} />
          <BharosaScoreBadge score={bharosaScore} />
        </div>
      </div>

      {/* 3 Verification Levels Roadmap */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardContent className="pt-5">
            <Badge variant="verified">Level 1 • Completed</Badge>
            <h2 className="mt-2 font-bold text-secondary">Phone Verified</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              OTP-verified mobile number + unique QR Worker ID (+10 Bharosa pts).
            </p>
          </CardContent>
        </Card>
        <Card className={workerLevel === 'level_2' || workerLevel === 'level_3' ? 'border-emerald-200 bg-emerald-50/40' : ''}>
          <CardContent className="pt-5">
            <Badge variant={workerLevel === 'level_2' || workerLevel === 'level_3' ? 'verified' : 'saffron'}>
              Level 2 • {workerLevel === 'level_2' || workerLevel === 'level_3' ? 'Verified' : 'Next Step'}
            </Badge>
            <h2 className="mt-2 font-bold text-secondary">Govt ID Verified</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Masked Aadhaar (last 4 only), e-Shram, or Skill India card (+18 Bharosa pts).
            </p>
          </CardContent>
        </Card>
        <Card className={workerLevel === 'level_3' ? 'border-emerald-200 bg-emerald-50/40' : ''}>
          <CardContent className="pt-5">
            <Badge variant={workerLevel === 'level_3' ? 'verified' : 'outline'}>
              Level 3 • Gold Standard
            </Badge>
            <h2 className="mt-2 font-bold text-secondary">Work & Portfolio Verified</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Customer job confirmation + Admin review of project photos (+25 Bharosa pts).
            </p>
          </CardContent>
        </Card>
      </div>

      {tips.length > 0 && (
        <Card className="border-saffron-200 bg-saffron-50/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-secondary">
              How to Improve Your Bharosa Score ({bharosaScore}/100)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1 text-xs font-semibold text-saffron-700">
              {tips.map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Submission Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
            Submit Verification Evidence
          </CardTitle>
          <CardDescription className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" />
            DigiLocker / Aadhaar eKYC Mock Integration: We NEVER collect or store your full 12-digit
            Aadhaar number. Only the last 4 digits are masked and audited.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="v-lvl">Target Level</Label>
                <select
                  id="v-lvl"
                  value={targetLevel}
                  onChange={(e) => setTargetLevel(e.target.value as 'level_2' | 'level_3')}
                  className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm font-semibold"
                >
                  <option value="level_2">Level 2 (Govt ID)</option>
                  <option value="level_3">Level 3 (Work Portfolio)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-doc">ID / Credential Type</Label>
                <select
                  id="v-doc"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as IdDocType)}
                  className="flex min-h-[48px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm font-semibold"
                >
                  <option value="aadhaar_last4">Aadhaar (Last 4 Digits Only)</option>
                  <option value="eshram">e-Shram UAN (Last 4)</option>
                  <option value="skill_india">Skill India / ITI Cert</option>
                  <option value="pan">PAN (Last 4)</option>
                  <option value="driving_license">Driving License (Last 4)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="v-id">
                  {docType === 'aadhaar_last4' ? 'Last 4 Digits Only (e.g. 4829)' : 'Last 4 Characters / Code'}
                </Label>
                <Input
                  id="v-id"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  maxLength={docType === 'aadhaar_last4' ? 4 : 12}
                  placeholder={docType === 'aadhaar_last4' ? '4829' : '4829'}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="v-notes">Verification Notes / Evidence Reference</Label>
              <Textarea
                id="v-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mention your e-Shram trade category, ITI certificate year, or portfolio project reference..."
                required
              />
            </div>

            {feedback && (
              <p
                role="alert"
                className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-900'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {feedback.text}
              </p>
            )}

            <Button type="submit" size="lg" disabled={submitting}>
              <Upload className="h-4 w-4" />
              {submitting ? 'Submitting...' : 'Submit for Admin Verification'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Previous Submissions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your Verification History ({submissions.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {submissions.length === 0 ? (
            <p className="text-xs text-muted-foreground">No verification submissions yet.</p>
          ) : (
            submissions.map((s) => (
              <div key={s.id} className="rounded-xl border p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-secondary">
                    {s.target_level.toUpperCase()} • {s.doc_type} ({s.masked_identifier})
                  </span>
                  <Badge
                    variant={
                      s.status === 'approved'
                        ? 'verified'
                        : s.status === 'rejected'
                        ? 'destructive'
                        : 'warning'
                    }
                  >
                    {s.status.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-muted-foreground">{s.submitted_notes}</p>
                {s.decision_reason && (
                  <p className="font-semibold text-secondary">Verifier Note: {s.decision_reason}</p>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
