import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fallbackJobAssist } from '@/lib/ai/fallbacks';
import { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
import { AI_PROMPTS } from '@/lib/ai/prompts';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit, getRequestIp } from '@/lib/security/sanitize';
import { JobAssistStrictSchema } from '@/schemas/api-schemas';

const JobAssistOutputSchema = z.object({
  title: z.string(),
  occupation_slug: z.string(),
  required_skills: z.array(z.string()),
  description: z.string(),
  workers_needed: z.number().int().min(1).max(100),
  city: z.string(),
  budget_type: z.enum(['fixed', 'range', 'per_day']),
  budget_min_inr: z.number().int().min(300),
  budget_max_inr: z.number().int().min(300),
  duration_label: z.string(),
  urgency: z.enum(['normal', 'urgent', 'today']),
});

export async function POST(req: NextRequest) {
  const rl = enforceRateLimit(`ai-job-assist:${getRequestIp(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  try {
    const bodyRes = await parseStrictBody(
      req,
      JobAssistStrictSchema,
      'Describe what work you need done.'
    );
    if (!bodyRes.ok) {
      return bodyRes.response;
    }

    const res = await generateStructuredWithFallback({
      prompt: AI_PROMPTS.jobAssist(bodyRes.data.plainDescription, bodyRes.data.cityHint),
      schema: JobAssistOutputSchema,
      fallback: () =>
        fallbackJobAssist(bodyRes.data.plainDescription, bodyRes.data.cityHint),
    });

    return NextResponse.json({
      ok: true,
      aiSuggested: true,
      provider: res.provider,
      draft: res.data,
    });
  } catch {
    return NextResponse.json({ error: 'Job assist unavailable' }, { status: 500 });
  }
}
