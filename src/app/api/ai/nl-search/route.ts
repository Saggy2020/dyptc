import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fallbackNlSearch } from '@/lib/ai/fallbacks';
import { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
import { AI_PROMPTS } from '@/lib/ai/prompts';
import { parseStrictBody } from '@/lib/security/api-guard';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { getRequestIp } from '@/lib/security/sanitize';
import { NlSearchInputStrictSchema } from '@/schemas/api-schemas';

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
  const ip = getRequestIp(req);
  if (!checkRateLimit(`ai-search:${ip}`, 30, 60_000).allowed) {
    return NextResponse.json({ error: 'Too many search requests' }, { status: 429 });
  }

  try {
    const bodyRes = await parseStrictBody(
      req,
      NlSearchInputStrictSchema,
      'Enter a natural-language query.'
    );
    if (!bodyRes.ok) {
      return bodyRes.response;
    }

    const res = await generateStructuredWithFallback({
      prompt: AI_PROMPTS.nlSearch(bodyRes.data.query),
      schema: NlSearchOutputSchema,
      fallback: () => fallbackNlSearch(bodyRes.data.query),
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
