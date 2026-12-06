import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { confirmJobCompletion } from '@/lib/services/trust-service';
import { ConfirmCompletionStrictSchema } from '@/schemas/api-schemas';

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const bodyRes = await parseStrictBody(
    req,
    ConfirmCompletionStrictSchema,
    'Invalid completion request'
  );
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const res = confirmJobCompletion(session, bodyRes.data);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json(res);
}
