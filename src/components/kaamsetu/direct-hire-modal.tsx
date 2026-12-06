'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface DirectHireModalProps {
  workerProfileId: string;
  workerName: string;
  defaultCity: string;
  defaultArea: string;
  isLoggedIn: boolean;
  userRole: string | null;
}

export function DirectHireModal({
  workerProfileId,
  workerName,
  defaultCity,
  defaultArea,
  isLoggedIn,
  userRole,
}: DirectHireModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState(defaultCity);
  const [area, setArea] = useState(defaultArea);
  const [budget, setBudget] = useState('1200');
  const [preferredDate, setPreferredDate] = useState('2026-12-09');
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isLoggedIn) {
    return (
      <Button asChild size="lg" className="w-full">
        <Link href="/auth?role=customer">
          <Send className="h-4 w-4" />
          Sign in to Send Direct Hire Enquiry
        </Link>
      </Button>
    );
  }

  if (userRole === 'worker') {
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      const res = await fetch('/api/direct-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workerProfileId,
          title,
          description,
          city,
          area,
          proposedBudgetInr: budget ? Number(budget) : undefined,
          preferredDate: preferredDate || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Failed to send enquiry');
        return;
      }
      setSentOk(true);
      router.refresh();
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        size="lg"
        className="w-full"
        onClick={() => {
          setSentOk(false);
          setOpen(true);
        }}
      >
        <Send className="h-4 w-4" />
        Send Direct Hire Enquiry
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Direct Hire Request to {workerName}</DialogTitle>
          </DialogHeader>

          {sentOk ? (
            <div className="space-y-4 py-4 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
              <div className="text-lg font-extrabold text-secondary">Enquiry Sent!</div>
              <p className="text-sm text-muted-foreground">
                {workerName} has been notified. Track responses and chat directly from your
                Dashboard.
              </p>
              <Button asChild className="w-full" onClick={() => setOpen(false)}>
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="dr-title">Work Requirement Title</Label>
                <Input
                  id="dr-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'dr-form-error' : undefined}
                  placeholder="e.g. Balcony Inverter Point & Earthing Check"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dr-desc">Work Details</Label>
                <Textarea
                  id="dr-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'dr-form-error' : undefined}
                  placeholder="Describe work, timings, and tools needed..."
                  required
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="dr-city">City</Label>
                  <Input id="dr-city" value={city} onChange={(e) => setCity(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dr-area">Area</Label>
                  <Input id="dr-area" value={area} onChange={(e) => setArea(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dr-budget">Proposed Budget (₹)</Label>
                  <Input
                    id="dr-budget"
                    type="number"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dr-date">Preferred Date</Label>
                  <Input
                    id="dr-date"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                  />
                </div>
              </div>
              {error && (
                <p id="dr-form-error" role="alert" className="text-xs font-semibold text-red-700">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={sending}>
                {sending ? 'Sending...' : 'Send Direct Request'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
