import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fallbackPortfolioAssist } from '@/lib/ai/fallbacks';
import { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
import { AI_PROMPTS } from '@/lib/ai/prompts';
import { parseStrictBody } from '@/lib/security/api-guard';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { getRequestIp } from '@/lib/security/sanitize';
import { validateAndSanitizeMediaUrl } from '@/lib/security/upload-validation';
import { PortfolioAssistStrictSchema } from '@/schemas/api-schemas';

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
  const ip = getRequestIp(req);
  if (!checkRateLimit(`ai-port:${ip}`, 20, 60_000).allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  try {
    const bodyRes = await parseStrictBody(
      req,
      PortfolioAssistStrictSchema,
      'Upload a valid work photo first.'
    );
    if (!bodyRes.ok) {
      return bodyRes.response;
    }

    const { imageDataUrl, tradeHint, targetLang } = bodyRes.data;
    const mediaCheck = validateAndSanitizeMediaUrl(imageDataUrl, 'image', 3_500_000);
    if (!mediaCheck.ok) {
      return NextResponse.json({ error: mediaCheck.error }, { status: 400 });
    }

    const match = mediaCheck.sanitizedUrl.match(/^data:([^;]+);base64,(.+)$/);
    const inlineMedia =
      match && match[1] && match[2] ? { mimeType: match[1], base64Data: match[2] } : undefined;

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
