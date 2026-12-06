import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fallbackJobAssist } from '@/lib/ai/fallbacks';
import { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
import { AI_PROMPTS } from '@/lib/ai/prompts';

const JobAssistInputSchema = z.object({
  plainDescription: z.string().trim().min(6).max(900),
  cityHint: z.string().max(60).default('Pune'),
});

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
  try {
    const body = await req.json();
    const parsed = JobAssistInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Describe what work you need done.' }, { status: 400 });
    }

    const res = await generateStructuredWithFallback({
      prompt: AI_PROMPTS.jobAssist(parsed.data.plainDescription, parsed.data.cityHint),
      schema: JobAssistOutputSchema,
      fallback: () => fallbackJobAssist(parsed.data.plainDescription, parsed.data.cityHint),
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
