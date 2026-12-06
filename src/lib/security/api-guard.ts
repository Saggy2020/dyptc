import { NextResponse } from 'next/server';
import { parseJsonBody } from '@/lib/errors';
import type { z } from 'zod';

/**
 * Parses JSON request body safely and validates against a Zod schema, returning either
 * validated typed data or an HTTP 400 NextResponse.
 */
export async function parseStrictBody<TSchema extends z.ZodTypeAny>(
  req: Request,
  schema: TSchema,
  fallbackError = 'Invalid request fields'
): Promise<
  { ok: true; data: z.infer<TSchema> } | { ok: false; response: NextResponse }
> {
  const jsonRes = await parseJsonBody(req);
  if (!jsonRes.ok) {
    return {
      ok: false,
      response: NextResponse.json({ error: jsonRes.error.message }, { status: 400 }),
    };
  }

  const parsed = schema.safeParse(jsonRes.data);
  if (!parsed.success) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? fallbackError },
        { status: 400 }
      ),
    };
  }

  return { ok: true, data: parsed.data };
}
