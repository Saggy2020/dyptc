'use client';

import { useState } from 'react';
import { Award, CheckCircle2, Sparkles, Volume2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { OCCUPATIONS_SEED } from '@/data/seed';
import type { AssessmentBankEntry } from '@/data/seed/assessments';

interface AssessmentsClientProps {
  initialBank: AssessmentBankEntry[];
  earnedBadges: string[];
  isWorker: boolean;
}

export function AssessmentsClient({
  initialBank,
  earnedBadges: initialBadges,
  isWorker,
}: AssessmentsClientProps) {
  const [bank, setBank] = useState(initialBank);
  const [selected, setSelected] = useState<AssessmentBankEntry>(initialBank[0]!);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<{
    scorePercentage: number;
    passed: boolean;
    badgeAwarded: string | null;
    feedback: Array<{
      question: string;
      isCorrect: boolean;
      correctOption: string;
      explanation: string;
    }>;
  } | null>(null);
  const [earnedBadges, setEarnedBadges] = useState(initialBadges);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function speakQuestion(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-IN';
    window.speechSynthesis.speak(utter);
  }

  async function handleGenerateAiQuiz(slug: string) {
    setGenerating(true);
    setResult(null);
    setAnswers([]);
    try {
      const res = await fetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate', occupation_slug: slug, lang: 'en' }),
      });
      if (res.ok) {
        const data = await res.json();
        setBank([data.assessment, ...bank]);
        setSelected(data.assessment);
      }
    } finally {
      setGenerating(false);
    }
  }

  async function handleSubmitQuiz(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessmentId: selected.id,
          answers: selected.questions.map((_, i) => answers[i] ?? 0),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setResult(data);
        if (data.badgeAwarded && !earnedBadges.includes(data.badgeAwarded)) {
          setEarnedBadges([...earnedBadges, data.badgeAwarded]);
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
            Practical Skill Assessments & Trade Badges
          </h1>
          <p className="text-sm text-muted-foreground">
            Scenario-based trade safety & craft tests (voice-assisted, offline-ready). Score 75%+ to
            earn verified Skill Badges on your public profile.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={generating}
          onClick={() => handleGenerateAiQuiz(selected.occupation_slug)}
        >
          <Sparkles className="h-4 w-4 text-primary" />
          {generating ? 'Generating Quiz...' : 'Generate AI Scenario Quiz'}
        </Button>
      </div>

      {earnedBadges.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-emerald-50/50 p-4">
          <span className="text-xs font-bold uppercase text-emerald-900">Your Earned Badges:</span>
          {earnedBadges.map((b) => (
            <Badge key={b} variant="verified" className="gap-1 py-1">
              <Award className="h-3.5 w-3.5" />
              {b}
            </Badge>
          ))}
        </div>
      )}

      {/* Assessment Picker */}
      <div className="flex flex-wrap gap-2">
        {bank.map((a) => {
          const occ = OCCUPATIONS_SEED.find((o) => o.slug === a.occupation_slug);
          const active = a.id === selected.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                setSelected(a);
                setAnswers([]);
                setResult(null);
              }}
              className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                active ? 'border-secondary bg-secondary text-white' : 'bg-card hover:bg-muted'
              }`}
            >
              {occ?.name_en ?? a.occupation_slug}: {a.badge_label}
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl text-secondary">{selected.title_en}</CardTitle>
          <CardDescription>
            {selected.title_hi} • Pass threshold: {selected.pass_percentage}%
            {!isWorker ? ' (Sign in as a Worker to save badge onto profile)' : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmitQuiz} className="space-y-5">
            {selected.questions.map((q, qIdx) => (
              <div key={qIdx} className="space-y-2.5 rounded-2xl border p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-secondary">
                    {qIdx + 1}. {q.question}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => speakQuestion(`${q.question}. Options: ${q.options.join(', ')}`)}
                    aria-label="Read question aloud"
                  >
                    <Volume2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oIdx) => {
                    const checked = answers[qIdx] === oIdx;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => {
                          const next = [...answers];
                          next[qIdx] = oIdx;
                          setAnswers(next);
                        }}
                        className={`min-h-[44px] rounded-xl border p-3 text-left text-xs font-semibold transition-colors ${
                          checked
                            ? 'border-primary bg-saffron-50 text-secondary ring-1 ring-primary'
                            : 'bg-background hover:bg-muted'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? 'Evaluating...' : 'Submit Practical Quiz'}
            </Button>
          </form>

          {result && (
            <div className="mt-6 space-y-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xl font-extrabold text-secondary">
                  Score: {result.scorePercentage}% —{' '}
                  {result.passed ? 'PASSED!' : 'Try Again (Need 75%+)'}
                </div>
                {result.badgeAwarded && (
                  <Badge variant="verified" className="py-1 text-sm">
                    <Award className="h-4 w-4" />
                    Awarded: {result.badgeAwarded}
                  </Badge>
                )}
              </div>

              <div className="space-y-2 text-xs">
                {result.feedback.map((f, idx) => (
                  <div key={idx} className="flex items-start gap-2 rounded-xl bg-card p-3">
                    {f.isCorrect ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    )}
                    <div>
                      <div className="font-bold text-secondary">{f.question}</div>
                      <div className="text-muted-foreground">
                        Correct: <strong>{f.correctOption}</strong> — {f.explanation}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
