'use client';

import Link from 'next/link';
import { GitCompare, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { VerificationBadge } from '@/components/kaamsetu/trust-badges';
import { COMPARE_MAX_WORKERS } from '@/constants/india-workforce';
import { formatINR } from '@/lib/utils';
import type { WorkerWithDistance } from '@/lib/services/workers-service';

interface WorkerCompareTrayProps {
  compareWorkers: WorkerWithDistance[];
  compareOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onRemoveWorker: (workerId: string) => void;
  onClear: () => void;
}

export function WorkerCompareTray({
  compareWorkers,
  compareOpen,
  onOpenChange,
  onRemoveWorker,
  onClear,
}: WorkerCompareTrayProps) {
  if (compareWorkers.length === 0) return null;

  return (
    <>
      <div className="fixed bottom-16 left-0 right-0 z-40 mx-auto max-w-4xl px-4 md:bottom-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-primary bg-secondary p-3.5 text-secondary-foreground shadow-elevated">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-extrabold text-saffron-200">
              Compare ({compareWorkers.length}/{COMPARE_MAX_WORKERS}):
            </span>
            {compareWorkers.map((cw) => (
              <span
                key={cw.id}
                className="inline-flex items-center gap-1 rounded-lg bg-navy-700 px-2.5 py-1 font-semibold"
              >
                {cw.full_name}
                <button
                  type="button"
                  onClick={() => onRemoveWorker(cw.id)}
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
              onClick={onClear}
              className="text-white hover:bg-navy-700"
            >
              Clear
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={compareWorkers.length < 2}
              onClick={() => onOpenChange(true)}
            >
              <GitCompare className="h-4 w-4" />
              Compare Now
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={compareOpen} onOpenChange={onOpenChange}>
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
    </>
  );
}
