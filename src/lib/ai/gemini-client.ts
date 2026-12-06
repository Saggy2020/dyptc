import type { z } from 'zod';
import { isGeminiConfigured } from '@/lib/env';

interface GeminiInlinePart {
  inlineData: {
    mimeType: string;
    data: string;
  };
}

interface GeminiTextPart {
  text: string;
}

type GeminiPart = GeminiTextPart | GeminiInlinePart;

async function callGeminiOnce(
  model: string,
  parts: GeminiPart[],
  timeoutMs = 12_000
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    return rawText ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Invokes Google Gemini server-side with timeout, 1 retry, Zod schema validation,
 * and automatic deterministic fallback if unconfigured or unreachable.
 */
export async function generateStructuredWithFallback<T>(options: {
  prompt: string;
  inlineMedia?: { mimeType: string; base64Data: string };
  schema: z.ZodType<T>;
  fallback: () => T;
  useVisionModel?: boolean;
}): Promise<{ data: T; provider: 'gemini' | 'fallback' }> {
  if (!isGeminiConfigured()) {
    return { data: options.fallback(), provider: 'fallback' };
  }

  const model = options.useVisionModel
    ? process.env.GEMINI_MODEL_VISION || 'gemini-2.5-flash'
    : process.env.GEMINI_MODEL_TEXT || 'gemini-2.5-flash';

  const parts: GeminiPart[] = [{ text: options.prompt }];
  if (options.inlineMedia) {
    parts.push({
      inlineData: {
        mimeType: options.inlineMedia.mimeType,
        data: options.inlineMedia.base64Data,
      },
    });
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await callGeminiOnce(model, parts);
    if (!raw) continue;
    try {
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsedJson = JSON.parse(cleaned);
      const validated = options.schema.safeParse(parsedJson);
      if (validated.success) {
        return { data: validated.data, provider: 'gemini' };
      }
    } catch {
      // Retry once or drop to fallback
    }
  }

  return { data: options.fallback(), provider: 'fallback' };
}
