import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fallbackPortfolioAssist } from '@/lib/ai/fallbacks';
import { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
import { AI_PROMPTS } from '@/lib/ai/prompts';
import { checkRateLimit } from '@/lib/security/rate-limit';

const PortfolioAssistInputSchema = z.object({
  imageDataUrl: z.string().min(10).max(3_500_000),
  tradeHint: z.string().max(100).default('Skilled Craft Work'),
  targetLang: z.enum(['en', 'hi', 'mr']).default('en'),
});

const PortfolioAssistOutputSchema = z.object({
  title: z.string(),
  title_hi: z.string(),
  title_mr: z.string(),
  category: z.string(),
  description: z.string(),
  description_hi: z.string(),
  description_mr: z.string(),
  materials_tools_used: z.array(z.string()),
  quality_tag: z.string(),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') ?? 'local';
  if (!checkRateLimit(`ai-port:${ip}`, 20, 60_000).allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = PortfolioAssistInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Upload a valid work photo first.' }, { status: 400 });
    }

    const { imageDataUrl, tradeHint, targetLang } = parsed.data;
    const match = imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
    const inlineMedia = match ? { mimeType: match[1], base64Data: match[2] } : undefined;

    const result = await generateStructuredWithFallback({
      prompt: AI_PROMPTS.portfolioAssist(tradeHint, targetLang),
      inlineMedia,
      useVisionModel: true,
      schema: PortfolioAssistOutputSchema,
      fallback: () => fallbackPortfolioAssist(tradeHint),
    });

    return NextResponse.json({
      ok: true,
      aiSuggested: true,
      provider: result.provider,
      suggestion: result.data,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to analyze photo' }, { status: 500 });
  }
}
