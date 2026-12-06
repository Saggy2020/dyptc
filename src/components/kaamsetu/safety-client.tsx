'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  IndianRupee,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Siren,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { TradeIcon } from '@/components/kaamsetu/trade-icon';
import { OCCUPATIONS_SEED } from '@/data/seed';
import {
  CITY_WAGE_MULTIPLIERS,
  checkOfferedWageFairness,
} from '@/lib/trust/wage-benchmarks';
import { formatINR } from '@/lib/utils';

export function SafetyClient({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [selectedSlug, setSelectedSlug] = useState(OCCUPATIONS_SEED[1]?.slug ?? 'electrician');
  const [city, setCity] = useState('Pune');
  const [offeredWage, setOfferedWage] = useState('650');

  // Emergency SOS state
  const [emergencyName, setEmergencyName] = useState('Sunita Kamble (Family)');
  const [emergencyPhone, setEmergencyPhone] = useState('9823011299');
  const [sosTriggered, setSosTriggered] = useState<string | null>(null);

  // Non-payment report state
  const [disputeTarget, setDisputeTarget] = useState('');
  const [disputeDetails, setDisputeDetails] = useState('');
  const [disputeMsg, setDisputeMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const wageAssessment = checkOfferedWageFairness(
    selectedSlug,
    city,
    Number(offeredWage) || 0
  );
  const {
    occupation: occ,
    cityMinInr: cityMin,
    cityRecommendedInr: cityRec,
    offeredWageInr: offeredNum,
    isUnderpaid,
  } = wageAssessment;

  function triggerSos() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setSosTriggered(
            `SOS Alert ready for ${emergencyName} (${emergencyPhone}) with GPS ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}.`
          );
        },
        () => {
          setSosTriggered(
            `SOS Alert ready for ${emergencyName} (${emergencyPhone}). National Emergency Helpline: 112 | Labour Helpline: 1800-11-0071.`
          );
        },
        { timeout: 4000 }
      );
    } else {
      setSosTriggered(
        `SOS Alert ready for ${emergencyName} (${emergencyPhone}). Call 112 immediately if in danger.`
      );
    }
  }

  async function submitNonPaymentReport(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoggedIn) {
      setDisputeMsg('Please sign in first to submit an official non-payment report.');
      return;
    }
    setSubmitting(true);
    setDisputeMsg(null);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetLabel: disputeTarget,
          reason: 'non_payment',
          details: disputeDetails,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDisputeMsg(data.error ?? 'Could not submit report');
        return;
      }
      setDisputeTarget('');
      setDisputeDetails('');
      setDisputeMsg(
        `Non-payment case #${data.report.id} logged with KAAM-SETU Trust & Moderation cell.`
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <Badge variant="verified" className="gap-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          Worker Dignity, Fair Wages & Site Safety
        </Badge>
        <h1 className="mt-2 text-2xl font-extrabold text-secondary sm:text-3xl">
          Fair Employment & Worker Safety Toolkit
        </h1>
        <p className="text-sm text-muted-foreground">
          Check fair daily wage benchmarks by trade & city, verify PPE safety checklists, trigger
          emergency SOS, or report non-payment disputes.
        </p>
      </div>

      {/* Emergency SOS Banner */}
      <Card className="border-2 border-red-200 bg-red-50/50">
        <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-extrabold text-red-800">
              <Siren className="h-5 w-5" />
              On-Site Emergency SOS & Safety Helplines
            </div>
            <p className="text-xs text-red-900/90">
              Emergency Police/Ambulance: <strong>112</strong> • Women Helpline:{' '}
              <strong>1091</strong> • National Labour Helpline: <strong>1800-11-0071</strong>
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Input
                value={emergencyName}
                onChange={(e) => setEmergencyName(e.target.value)}
                aria-label="Emergency contact name"
                placeholder="Emergency contact name"
                className="h-9 min-h-[38px] max-w-[200px] bg-white text-xs"
              />
              <Input
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                aria-label="Emergency phone number"
                placeholder="Emergency phone"
                className="h-9 min-h-[38px] max-w-[160px] bg-white text-xs"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:items-end">
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="destructive" size="lg" onClick={triggerSos}>
                <Siren className="h-5 w-5" />
                Trigger Emergency SOS
              </Button>
              <Button asChild variant="outline" size="lg" className="bg-white">
                <a href="tel:112">
                  <PhoneCall className="h-4 w-4 text-red-700" />
                  Call 112
                </a>
              </Button>
            </div>
            {sosTriggered && (
              <p className="max-w-md text-xs font-bold text-red-800">{sosTriggered}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Fair Wage Benchmark Checker */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-emerald-700" />
              Fair Wage Benchmark Checker
            </CardTitle>
            <CardDescription>
              Compare an offered daily rate against statutory minimum-wage aware local benchmarks.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="safety-trade" className="mb-1 block text-xs">
                  Trade
                </Label>
                <select
                  id="safety-trade"
                  value={selectedSlug}
                  onChange={(e) => setSelectedSlug(e.target.value)}
                  className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-2.5 text-sm font-semibold"
                >
                  {OCCUPATIONS_SEED.map((o) => (
                    <option key={o.slug} value={o.slug}>
                      {o.name_en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="safety-city" className="mb-1 block text-xs">
                  City
                </Label>
                <select
                  id="safety-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-2.5 text-sm font-semibold"
                >
                  {Object.keys(CITY_WAGE_MULTIPLIERS).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="safety-wage" className="mb-1 block text-xs">
                  Offered Rate (₹/day)
                </Label>
                <Input
                  id="safety-wage"
                  type="number"
                  value={offeredWage}
                  onChange={(e) => setOfferedWage(e.target.value)}
                />
              </div>
            </div>

            <div className="rounded-2xl border bg-muted/40 p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-semibold">Fair Minimum ({city}):</span>
                <span className="font-extrabold text-secondary">{formatINR(cityMin)}/day</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-semibold">Recommended Skilled Rate:</span>
                <span className="font-extrabold text-emerald-700">{formatINR(cityRec)}/day</span>
              </div>
            </div>

            {isUnderpaid ? (
              <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Offered rate ({formatINR(offeredNum)}/day) is BELOW local market benchmark (
                  {formatINR(cityMin)}/day) for {occ.name_en} in {city}. Consider negotiating fair
                  minimum-wage compliant pay.
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Offered rate meets or exceeds fair local market benchmarks for {occ.name_en} in{' '}
                  {city}.
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Trade Safety Checklist */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <TradeIcon iconKey={occ.icon_key} size="md" />
              <div>
                <CardTitle>{occ.name_en} — Site Safety Checklist</CardTitle>
                <CardDescription>
                  Verify these PPE & site safeguards before starting work.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {occ.safety_checklist.map((item) => (
              <label
                key={item}
                className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm font-medium hover:bg-muted/40"
              >
                <input type="checkbox" className="mt-1 h-4 w-4 accent-emerald-700" />
                <span>{item}</span>
              </label>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Report Non-Payment Dispute Flow */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-secondary">
            <ShieldAlert className="h-5 w-5 text-red-700" />
            Report Non-Payment or Unsafe Site Dispute
          </CardTitle>
          <CardDescription>
            Workers never have to accept wage theft silently. Reports trigger immediate review by
            KAAM-SETU Trust Moderators and protect future workers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitNonPaymentReport} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="np-target">Contractor / Customer / Site Name</Label>
                <Input
                  id="np-target"
                  value={disputeTarget}
                  onChange={(e) => setDisputeTarget(e.target.value)}
                  placeholder="e.g. XYZ Site Contractor, Wakad"
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="np-details">Unpaid Amount, Days Worked & Details</Label>
              <Textarea
                id="np-details"
                value={disputeDetails}
                onChange={(e) => setDisputeDetails(e.target.value)}
                placeholder="Mention dates worked, agreed daily/project rate, and unpaid ₹ balance..."
                required
              />
            </div>
            {disputeMsg && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900">
                {disputeMsg}
              </p>
            )}
            <Button type="submit" variant="destructive" disabled={submitting}>
              {submitting ? 'Filing Case...' : 'Submit Non-Payment Report'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
