import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { TradeIcon } from '@/components/kaamsetu/trade-icon';
import {
  AvailabilityChip,
  BharosaScoreBadge,
  VerificationBadge,
  WorkerIdBadge,
} from '@/components/kaamsetu/trust-badges';
import { OCCUPATIONS_SEED } from '@/data/seed';

export default function DesignSystemPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-3xl font-extrabold text-secondary">
          KAAM-SETU Design System & Accessibility Tokens
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Warm sandstone surfaces, saffron action tokens, deep trust blue headers, WCAG AA contrast,
          Devanagari + Latin font pairing, and 48px+ thumb-friendly controls.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Color Tokens & Typography</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-xl bg-primary p-4 text-primary-foreground">
            <div className="font-bold">Primary Saffron</div>
            <div className="text-xs opacity-90">#E85D04 — Primary CTAs</div>
          </div>
          <div className="rounded-xl bg-secondary p-4 text-secondary-foreground">
            <div className="font-bold">Deep Trust Blue</div>
            <div className="text-xs opacity-90">#0F2A4A — Headers & IDs</div>
          </div>
          <div className="rounded-xl bg-success p-4 text-success-foreground">
            <div className="font-bold">Verified Emerald</div>
            <div className="text-xs opacity-90">#15803D — L3 & Bharosa</div>
          </div>
          <div className="rounded-xl border bg-background p-4 text-foreground">
            <div className="font-bold">Warm Sandstone</div>
            <div className="text-xs text-muted-foreground">#FAF8F5 — Sun-friendly bg</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trust Badges, Buttons & Progress</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary CTA</Button>
            <Button variant="secondary">Trust Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="success">Verified Action</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <WorkerIdBadge workerId="KS-MH-26-A7K2P9" />
            <VerificationBadge level="level_3" />
            <VerificationBadge level="level_2" />
            <VerificationBadge level="level_1" />
            <BharosaScoreBadge score={94} />
            <AvailabilityChip status="available_now" />
            <Badge variant="saffron">AI Assisted</Badge>
          </div>
          <div className="max-w-md space-y-1">
            <div className="text-xs font-bold">Profile Completeness (85%)</div>
            <Progress value={85} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>12 Skilled Trade Illustrations</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {OCCUPATIONS_SEED.map((occ) => (
            <div key={occ.id} className="flex flex-col items-center rounded-xl border p-3 text-center">
              <TradeIcon iconKey={occ.icon_key} size="lg" />
              <div className="mt-2 text-xs font-bold text-secondary">{occ.name_en}</div>
              <div className="text-[11px] text-muted-foreground">{occ.name_hi}</div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
