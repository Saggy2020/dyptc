import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fallbackVoiceOnboard } from '@/lib/ai/fallbacks';
import { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
import { AI_PROMPTS } from '@/lib/ai/prompts';
import { checkRateLimit } from '@/lib/security/rate-limit';

const VoiceRequestSchema = z.object({
  transcript: z.string().trim().min(5).max(1200),
  uiLang: z.enum(['en', 'hi', 'mr']).default('hi'),
  audioBase64: z.string().max(4_000_000).optional(),
  audioMimeType: z.string().max(60).optional(),
});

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
  const ip = req.headers.get('x-forwarded-for') ?? 'local';
  if (!checkRateLimit(`ai-voice:${ip}`, 20, 60_000).allowed) {
    return NextResponse.json({ error: 'Too many AI requests, please pause briefly.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = VoiceRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Please speak or enter at least a sentence.' },
        { status: 400 }
      );
    }

    const { transcript, uiLang, audioBase64, audioMimeType } = parsed.data;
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
