import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ASSESSMENTS_BANK } from '@/data/seed/assessments';
import { OCCUPATIONS_SEED } from '@/data/seed';
import { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
import { AI_PROMPTS } from '@/lib/ai/prompts';
import { getCurrentSession } from '@/lib/auth/session';
import { parseJsonBody } from '@/lib/errors';
import { enforceRateLimit, getRequestIp } from '@/lib/security/sanitize';
import { pushNotification } from '@/lib/services/jobs-service';
import { recalculateWorkerBharosa } from '@/lib/services/trust-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { GenerateQuizStrictSchema, SubmitAttemptStrictSchema } from '@/schemas/api-schemas';

const AiQuizOutputSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string(),
        options: z.array(z.string()).length(4),
        correctIndex: z.number().int().min(0).max(3),
        explanation: z.string(),
      })
    )
    .min(3),
});

export async function GET() {
  return NextResponse.json({ assessments: ASSESSMENTS_BANK });
}

export async function POST(req: NextRequest) {
  const rl = enforceRateLimit(`assessments:${getRequestIp(req)}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  const jsonRes = await parseJsonBody<Record<string, unknown>>(req);
  if (!jsonRes.ok) {
    return NextResponse.json({ error: jsonRes.error.message }, { status: 400 });
  }
  const body = jsonRes.data;

  // Action A: generate fresh AI scenario quiz for a trade
  if (body.action === 'generate') {
    const parsedGen = GenerateQuizStrictSchema.safeParse(body);
    if (!parsedGen.success) {
      return NextResponse.json({ error: 'Invalid trade for quiz generation' }, { status: 400 });
    }
    const occ =
      OCCUPATIONS_SEED.find((o) => o.slug === parsedGen.data.occupation_slug) ??
      OCCUPATIONS_SEED[1] ??
      OCCUPATIONS_SEED[0]!;
    const bankMatch =
      ASSESSMENTS_BANK.find((a) => a.occupation_slug === occ.slug) ?? ASSESSMENTS_BANK[0]!;

    const aiRes = await generateStructuredWithFallback({
      prompt: AI_PROMPTS.generateQuiz(occ.name_en, parsedGen.data.lang),
      schema: AiQuizOutputSchema,
      fallback: () => ({ questions: bankMatch.questions }),
    });

    return NextResponse.json({
      ok: true,
      provider: aiRes.provider,
      assessment: {
        ...bankMatch,
        id: `ai-${occ.slug}-${Date.now()}`,
        title_en: `AI Practical Quiz: ${occ.name_en}`,
        questions: aiRes.data.questions,
      },
    });
  }

  // Action B: grade assessment attempt & award Skill Badge
  const session = await getCurrentSession();
  const parsed = SubmitAttemptStrictSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid quiz answers' }, { status: 400 });
  }

  const assessment =
    ASSESSMENTS_BANK.find((a) => a.id === parsed.data.assessmentId) ?? ASSESSMENTS_BANK[0]!;

  let correctCount = 0;
  const feedback = assessment.questions.map((q, idx) => {
    const isCorrect = parsed.data.answers[idx] === q.correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      question: q.question,
      isCorrect,
      correctOption: q.options[q.correctIndex],
      explanation: q.explanation,
    };
  });

  const scorePercentage = Math.round((correctCount / assessment.questions.length) * 100);
  const passed = scorePercentage >= assessment.pass_percentage;

  let badgeAwarded: string | null = null;
  if (passed && session?.role === 'worker') {
    const worker = getOrCreateWorkerForSession(session);
    if (!worker.badges.includes(assessment.badge_label)) {
      worker.badges.push(assessment.badge_label);
    }
    badgeAwarded = assessment.badge_label;
    recalculateWorkerBharosa(worker.id);
    pushNotification({
      user_id: worker.user_id,
      type: 'badge_earned',
      title: `Skill Badge Earned: ${assessment.badge_label}`,
      body: `You scored ${scorePercentage}% on ${assessment.title_en}!`,
      action_url: `/worker/${worker.worker_id}`,
    });
  }

  return NextResponse.json({
    ok: true,
    scorePercentage,
    passed,
    badgeAwarded,
    feedback,
  });
}
