'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, MessageSquareReply, ShieldCheck, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ReviewSeed, UserRole } from '@/types/domain';

export interface CompletionItem {
  kind: 'application' | 'direct_request';
  id: string;
  title: string;
  workerName: string;
  customerName: string;
  workerConfirmed: boolean;
  customerConfirmed: boolean;
  alreadyReviewed: boolean;
}

interface ReviewsClientProps {
  role: UserRole;
  completions: CompletionItem[];
  reviews: ReviewSeed[];
}

export function ReviewsClient({
  role,
  completions: initialCompletions,
  reviews: initialReviews,
}: ReviewsClientProps) {
  const router = useRouter();
  const [completions, setCompletions] = useState(initialCompletions);
  const [reviews, setReviews] = useState(initialReviews);

  // Active review form
  const [activeComp, setActiveComp] = useState<CompletionItem | null>(
    initialCompletions.find(
      (c) => c.workerConfirmed && c.customerConfirmed && !c.alreadyReviewed
    ) ?? null
  );
  const [quality, setQuality] = useState(5);
  const [punctuality, setPunctuality] = useState(5);
  const [behaviour, setBehaviour] = useState(5);
  const [safety, setSafety] = useState(5);
  const [valueMoney, setValueMoney] = useState(5);
  const [comment, setComment] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Worker 1-time reply state
  const [replyTexts, setReplyTexts] = useState<Record<string, string>>({});

  async function handleConfirm(item: CompletionItem) {
    setBusy(true);
    try {
      const res = await fetch('/api/completions/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          item.kind === 'application'
            ? { applicationId: item.id }
            : { directRequestId: item.id }
        ),
      });
      if (res.ok) {
        const data = await res.json();
        const updatedItem: CompletionItem = {
          ...item,
          workerConfirmed: role === 'worker' ? true : item.workerConfirmed,
          customerConfirmed: role !== 'worker' ? true : item.customerConfirmed,
        };
        setCompletions((prev) =>
          prev.map((c) => (c.id === item.id ? updatedItem : c))
        );
        if (data.dualConfirmed && role !== 'worker' && !updatedItem.alreadyReviewed) {
          setActiveComp(updatedItem);
        }
        setFeedback({
          type: 'ok',
          text: data.dualConfirmed
            ? 'Dual completion confirmed! Bharosa points awarded & verified review unlocked.'
            : 'Your completion confirmation is saved. Waiting for the other side to confirm.',
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeComp) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: activeComp.kind === 'application' ? activeComp.id : undefined,
          directRequestId: activeComp.kind === 'direct_request' ? activeComp.id : undefined,
          quality,
          punctuality,
          behaviour,
          safety,
          value_for_money: valueMoney,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error ?? 'Could not submit review' });
        return;
      }
      setReviews([data.review, ...reviews]);
      setCompletions((prev) =>
        prev.map((c) => (c.id === activeComp.id ? { ...c, alreadyReviewed: true } : c))
      );
      setActiveComp(null);
      setComment('');
      setFeedback({
        type: 'ok',
        text: 'Verified review submitted and Bharosa Score updated!',
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleWorkerReply(reviewId: string) {
    const text = (replyTexts[reviewId] ?? '').trim();
    if (!text) return;
    const res = await fetch(`/api/reviews/${reviewId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: text }),
    });
    if (res.ok) {
      const data = await res.json();
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? data.review : r)));
      router.refresh();
    }
  }

  const dimensions: Array<{ label: string; val: number; setter: (n: number) => void }> = [
    { label: 'Work Quality', val: quality, setter: setQuality },
    { label: 'Punctuality', val: punctuality, setter: setPunctuality },
    { label: 'Behaviour & Respect', val: behaviour, setter: setBehaviour },
    { label: 'Safety Practices', val: safety, setter: setSafety },
    { label: 'Value for Money', val: valueMoney, setter: setValueMoney },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
          Completion Confirmations & Verified Reviews
        </h1>
        <p className="text-sm text-muted-foreground">
          Anti-fake-review safeguard: only jobs confirmed by both Worker and Customer generate
          Bharosa reputation points and unlock reviews.
        </p>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          aria-live="polite"
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Dual Confirmation Tracker */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-secondary">
            Job Completion Confirmation Queue ({completions.length})
          </CardTitle>
          <CardDescription>
            Both parties click &ldquo;Confirm Job Completed&rdquo; to lock work history and unlock
            ratings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {completions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hired or completed jobs awaiting confirmation right now.
            </p>
          ) : (
            completions.map((item) => {
              const dualDone = item.workerConfirmed && item.customerConfirmed;
              const mySideConfirmed =
                role === 'worker' ? item.workerConfirmed : item.customerConfirmed;
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
                >
                  <div>
                    <div className="font-bold text-secondary">{item.title}</div>
                    <div className="text-xs text-muted-foreground">
                      Worker: {item.workerName} • Customer: {item.customerName}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-[11px]">
                      <Badge variant={item.workerConfirmed ? 'verified' : 'outline'}>
                        Worker {item.workerConfirmed ? 'Confirmed' : 'Pending'}
                      </Badge>
                      <Badge variant={item.customerConfirmed ? 'verified' : 'outline'}>
                        Customer {item.customerConfirmed ? 'Confirmed' : 'Pending'}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!mySideConfirmed && (
                      <Button
                        type="button"
                        size="sm"
                        variant="success"
                        disabled={busy}
                        onClick={() => handleConfirm(item)}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm Completed
                      </Button>
                    )}
                    {dualDone && role !== 'worker' && !item.alreadyReviewed && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setActiveComp(item)}
                      >
                        <Star className="h-4 w-4" />
                        Write Review
                      </Button>
                    )}
                    {item.alreadyReviewed && (
                      <Badge variant="verified">Reviewed</Badge>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Multi-Dimensional Review Form */}
      {activeComp && role !== 'worker' && (
        <Card className="border-2 border-primary/40">
          <CardHeader>
            <CardTitle className="text-lg text-secondary">
              Rate {activeComp.workerName} — {activeComp.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {dimensions.map((d) => (
                  <div key={d.label} className="rounded-xl border p-3">
                    <div className="text-xs font-bold text-secondary">{d.label}</div>
                    <div
                      role="radiogroup"
                      aria-label={d.label}
                      className="mt-2 flex flex-wrap gap-1.5"
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          role="radio"
                          aria-checked={d.val === star}
                          aria-label={`${star} out of 5 stars for ${d.label}`}
                          onClick={() => d.setter(star)}
                          className={`min-h-[44px] min-w-[44px] rounded-lg px-2 py-1 text-xs font-bold ${
                            star <= d.val
                              ? 'bg-amber-400 text-navy-900'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {star}★
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rev-comment">Written Feedback</Label>
                <Textarea
                  id="rev-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share details on quality, punctuality, safety gear, and cleanliness..."
                  required
                />
              </div>

              <Button type="submit" size="lg" disabled={busy}>
                Submit Verified Review
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Existing Reviews */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-secondary">
            Recent Verified Reviews ({reviews.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {reviews.map((rev) => (
            <div key={rev.id} className="rounded-2xl border p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-secondary">
                    {rev.reviewer_name} ({rev.reviewer_city})
                  </div>
                  <div className="text-xs text-muted-foreground">{rev.job_title}</div>
                </div>
                <div className="flex items-center gap-2">
                  {rev.ai_moderation_status && rev.ai_moderation_status !== 'clean' && (
                    <Badge variant="warning">{rev.ai_moderation_status}</Badge>
                  )}
                  <Badge variant="verified">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {rev.overall_rating.toFixed(1)} ★
                  </Badge>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                <span>Quality: {rev.quality}/5</span>
                <span>• Punctuality: {rev.punctuality}/5</span>
                <span>• Behaviour: {rev.behaviour}/5</span>
                <span>• Safety: {rev.safety}/5</span>
                <span>• Value: {rev.value_for_money}/5</span>
              </div>

              <p className="text-sm text-foreground">{rev.comment}</p>

              {rev.worker_reply ? (
                <div className="rounded-xl border bg-muted/40 px-3 py-2 text-xs">
                  <strong className="text-secondary">Worker Reply:</strong> {rev.worker_reply}
                </div>
              ) : (
                role === 'worker' && (
                  <div className="flex gap-2 pt-1">
                    <Input
                      value={replyTexts[rev.id] ?? ''}
                      onChange={(e) =>
                        setReplyTexts({ ...replyTexts, [rev.id]: e.target.value })
                      }
                      placeholder="Write a 1-time polite reply..."
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleWorkerReply(rev.id)}
                    >
                      <MessageSquareReply className="h-4 w-4" />
                      Reply
                    </Button>
                  </div>
                )
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
