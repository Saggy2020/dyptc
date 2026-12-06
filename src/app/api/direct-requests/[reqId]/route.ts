import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { transitionDirectRequestStatus } from '@/lib/services/jobs-service';
import { UpdateDirectReqStrictSchema } from '@/schemas/api-schemas';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ reqId: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { reqId } = await context.params;
  const bodyRes = await parseStrictBody(req, UpdateDirectReqStrictSchema, 'Invalid status');
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const res = transitionDirectRequestStatus(session, reqId, bodyRes.data.status);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 403 });
  }

  return NextResponse.json({ ok: true, request: res.request });
}
