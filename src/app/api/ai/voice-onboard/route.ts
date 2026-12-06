import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fallbackVoiceOnboard } from '@/lib/ai/fallbacks';
import { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
import { AI_PROMPTS } from '@/lib/ai/prompts';
import { parseStrictBody } from '@/lib/security/api-guard';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { getRequestIp } from '@/lib/security/sanitize';
import { VoiceOnboardStrictSchema } from '@/schemas/api-schemas';

const VoiceExtractionSchema = z.object({
  full_name: z.string().default(''),
  occupation_slug: z.string().default('electrician'),
  years_experience: z.number().min(0).max(60).default(5),
  city: z.string().default('Pune'),
  area: z.string().default('Kothrud'),
  skills: z.array(z.string()).default([]),
  expected_wage_min: z.number().min(300).max(10000).default(800),
  expected_wage_max: z.number().min(300).max(15000).default(1050),
  languages_spoken: z.array(z.enum(['en', 'hi', 'mr', 'ta', 'te', 'kn', 'bn', 'gu'])).default(['hi']),
  bio: z.string().default(''),
});

export async function POST(req: NextRequest) {
  const ip = getRequestIp(req);
  if (!checkRateLimit(`ai-voice:${ip}`, 20, 60_000).allowed) {
    return NextResponse.json({ error: 'Too many AI requests, please pause briefly.' }, { status: 429 });
  }

  try {
    const bodyRes = await parseStrictBody(
      req,
      VoiceOnboardStrictSchema,
      'Please speak or enter at least a sentence.'
    );
    if (!bodyRes.ok) {
      return bodyRes.response;
    }

    const { transcript, uiLang, audioBase64, audioMimeType } = bodyRes.data;
    const result = await generateStructuredWithFallback({
      prompt: AI_PROMPTS.voiceOnboard(transcript, uiLang),
      inlineMedia:
        audioBase64 && audioMimeType
          ? { mimeType: audioMimeType, base64Data: audioBase64.replace(/^data:[^;]+;base64,/, '') }
          : undefined,
      schema: VoiceExtractionSchema,
      fallback: () => fallbackVoiceOnboard(transcript, uiLang),
    });

    return NextResponse.json({
      ok: true,
      aiSuggested: true,
      provider: result.provider,
      extracted: result.data,
    });
  } catch {
    return NextResponse.json({ error: 'Voice processing failed' }, { status: 500 });
  }
}
