'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { TradeIcon } from '@/components/kaamsetu/trade-icon';
import { BharosaScoreBadge, VerificationBadge } from '@/components/kaamsetu/trust-badges';
import { formatINR } from '@/lib/utils';
import type { WorkerSeed } from '@/types/domain';

interface TeamRolePlan {
  occupation_slug: string;
  occupation_name: string;
  icon_key: string;
  headcount: number;
  estimated_days: number;
  daily_budget_inr: number;
  estimated_role_cost_inr: number;
  rationale: string;
  matched_workers: WorkerSeed[];
}

export function TeamBuilderClient() {
  const [projectDesc, setProjectDesc] = useState(
    '2-BHK full apartment renovation in Baner Pune including bathroom plumbing, concealed wiring, modular wardrobe carpentry, and repainting.'
  );
  const [city, setCity] = useState('Pune');
  const [building, setBuilding] = useState(false);
  const [plan, setPlan] = useState<{
    provider: string;
    project_summary: string;
    total_estimated_labor_inr: number;
    roles: TeamRolePlan[];
  } | null>(null);

  async function handleBuildTeam(e: React.FormEvent) {
    e.preventDefault();
    setBuilding(true);
    try {
      const res = await fetch('/api/ai/team-builder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectDescription: projectDesc, cityHint: city }),
      });
      if (res.ok) {
        const data = await res.json();
        setPlan(data);
      }
    } finally {
      setBuilding(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <Badge variant="saffron" className="gap-1">
          <Sparkles className="h-3.5 w-3.5" />
          Contractor AI Team Builder
        </Badge>
        <h1 className="mt-2 text-2xl font-extrabold text-secondary sm:text-3xl">
          Build a Multi-Trade Crew From One Project Brief
        </h1>
        <p className="text-sm text-muted-foreground">
          Describe your project (&ldquo;2-BHK renovation&rdquo;, &ldquo;Clinic fitout&rdquo;) and
          AI recommends the exact trade mix, labour budget, and top local KAAM-SETU workers for
          every role.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Project Scope</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleBuildTeam} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="sm:col-span-3">
                <Label htmlFor="tb-desc" className="sr-only">
                  Project Scope Description
                </Label>
                <Textarea
                  id="tb-desc"
                  value={projectDesc}
                  onChange={(e) => setProjectDesc(e.target.value)}
                  placeholder="Describe project type, rooms, city, and timeline..."
                  required
                />
              </div>
              <div className="space-y-3">
                <Label htmlFor="tb-city" className="sr-only">
                  City
                </Label>
                <Input
                  id="tb-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City (Pune, Mumbai...)"
                />
                <Button type="submit" size="lg" className="w-full" disabled={building}>
                  <Sparkles className="h-4 w-4" />
                  {building ? 'Planning Crew...' : 'Propose Team'}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {plan && (
        <div className="space-y-5">
          <Card className="border-2 border-saffron-200 bg-saffron-50/50">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
              <div>
                <Badge variant="saffron">AI Suggested ({plan.provider})</Badge>
                <h2 className="mt-1 text-lg font-extrabold text-secondary">
                  {plan.project_summary}
                </h2>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold uppercase text-muted-foreground">
                  Est. Total Labour Budget
                </div>
                <div className="text-2xl font-extrabold text-emerald-700">
                  {formatINR(plan.total_estimated_labor_inr)}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            {plan.roles.map((role) => (
              <Card key={role.occupation_slug}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <TradeIcon iconKey={role.icon_key} size="md" />
                      <div>
                        <CardTitle className="text-lg text-secondary">
                          {role.occupation_name} — <Users className="inline h-4 w-4" />{' '}
                          {role.headcount} worker(s) needed
                        </CardTitle>
                        <CardDescription>{role.rationale}</CardDescription>
                      </div>
                    </div>
                    <div className="text-right text-xs">
                      <div className="font-bold text-secondary">
                        {formatINR(role.daily_budget_inr)}/day × {role.estimated_days} days
                      </div>
                      <div className="font-extrabold text-emerald-700">
                        Subtotal: {formatINR(role.estimated_role_cost_inr)}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {role.matched_workers.map((w) => (
                      <div
                        key={w.id}
                        className="flex flex-col justify-between rounded-xl border bg-background p-3.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-secondary">{w.full_name}</span>
                            <BharosaScoreBadge score={w.bharosa_score} />
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {w.area}, {w.city} • {w.years_experience} yrs •{' '}
                            {formatINR(w.expected_wage_min)}/day
                          </div>
                          <div className="mt-2">
                            <VerificationBadge level={w.verification_level} />
                          </div>
                        </div>
                        <Button asChild size="sm" variant="secondary" className="mt-3 w-full">
                          <Link href={`/worker/${w.worker_id}`}>View & Direct Hire</Link>
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
