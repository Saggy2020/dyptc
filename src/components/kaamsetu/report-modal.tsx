'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Flag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ReportReason } from '@/types/domain';

interface ReportModalProps {
  targetLabel: string;
  reportedUserId?: string;
  reportedWorkerIdCode?: string;
  reportedJobId?: string;
  isLoggedIn: boolean;
}

const REASONS: Array<{ id: ReportReason; label: string }> = [
  { id: 'non_payment', label: 'Non-Payment / Wage Dispute' },
  { id: 'fake_profile', label: 'Fake Identity / Impersonation' },
  { id: 'stock_or_stolen_photos', label: 'Stolen / Stock Portfolio Photos' },
  { id: 'misconduct', label: 'Unprofessional Misconduct' },
  { id: 'unsafe_site', label: 'Unsafe Work Conditions' },
  { id: 'harassment', label: 'Harassment' },
  { id: 'spam', label: 'Spam / Scam' },
];

export function ReportModal({
  targetLabel,
  reportedUserId,
  reportedWorkerIdCode,
  reportedJobId,
  isLoggedIn,
}: ReportModalProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('non_payment');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isLoggedIn) {
    return (
      <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
        <Link href="/auth">
          <Flag className="h-3.5 w-3.5" />
          Report / Flag
        </Link>
      </Button>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportedUserId,
          reportedWorkerIdCode,
          reportedJobId,
          targetLabel,
          reason,
          details,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Failed to submit report');
        return;
      }
      setDone(true);
      setDetails('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-muted-foreground hover:text-red-700"
        onClick={() => {
          setDone(false);
          setOpen(true);
        }}
      >
        <Flag className="h-3.5 w-3.5" />
        Report Issue
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Report / Flag: {targetLabel}</DialogTitle>
          </DialogHeader>

          {done ? (
            <div className="space-y-3 py-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
              <div className="font-bold text-secondary">Report Submitted to Trust Team</div>
              <p className="text-xs text-muted-foreground">
                Moderators will review this evidence in the Admin queue.
              </p>
              <Button type="button" onClick={() => setOpen(false)} className="w-full">
                Done
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="rep-reason">Reason</Label>
                <select
                  id="rep-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value as ReportReason)}
                  className="flex min-h-[46px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm font-semibold"
                >
                  {REASONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rep-details">Details & Evidence</Label>
                <Textarea
                  id="rep-details"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'rep-form-error' : undefined}
                  placeholder="Describe what happened, dates, or agreed wage details..."
                  required
                />
              </div>
              {error && (
                <p id="rep-form-error" role="alert" className="text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}
              <Button type="submit" variant="destructive" className="w-full" disabled={busy}>
                {busy ? 'Submitting...' : 'Submit Report'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
