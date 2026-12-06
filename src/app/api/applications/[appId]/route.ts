import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { transitionApplicationStatus } from '@/lib/services/jobs-service';
import { UpdateApplicationStrictSchema } from '@/schemas/api-schemas';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ appId: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { appId } = await context.params;
  const bodyRes = await parseStrictBody(
    req,
    UpdateApplicationStrictSchema,
    'Invalid status transition'
  );
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const res = transitionApplicationStatus(
    session,
    appId,
    bodyRes.data.status,
    bodyRes.data.note
  );
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 403 });
  }

  return NextResponse.json({ ok: true, application: res.application });
}
