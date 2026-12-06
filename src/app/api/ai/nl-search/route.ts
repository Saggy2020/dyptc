import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fallbackNlSearch } from '@/lib/ai/fallbacks';
import { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
import { AI_PROMPTS } from '@/lib/ai/prompts';
import { checkRateLimit } from '@/lib/security/rate-limit';

const NlSearchInputSchema = z.object({
  query: z.string().trim().min(2).max(400),
});

const NlSearchOutputSchema = z.object({
  occupation_slug: z.string().nullable(),
  city: z.string().nullable(),
  area: z.string().nullable(),
  max_wage: z.number().nullable(),
  availability: z.enum(['available_now', 'available_from_date']).nullable(),
  keywords: z.array(z.string()),
  explanation: z.string(),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') ?? 'local';
  if (!checkRateLimit(`ai-search:${ip}`, 30, 60_000).allowed) {
    return NextResponse.json({ error: 'Too many search requests' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = NlSearchInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Enter a natural-language query.' }, { status: 400 });
    }

    const res = await generateStructuredWithFallback({
      prompt: AI_PROMPTS.nlSearch(parsed.data.query),
      schema: NlSearchOutputSchema,
      fallback: () => fallbackNlSearch(parsed.data.query),
    });

    return NextResponse.json({
      ok: true,
      aiSuggested: true,
      provider: res.provider,
      filters: res.data,
    });
  } catch {
    return NextResponse.json({ error: 'Search parsing failed' }, { status: 500 });
  }
}
