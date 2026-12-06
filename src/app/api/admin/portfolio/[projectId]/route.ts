import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { reviewPortfolioVerification } from '@/lib/services/trust-service';
import { AdminPortfolioDecisionStrictSchema } from '@/schemas/api-schemas';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ projectId: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin verifier role required' }, { status: 403 });
  }

  const { projectId } = await context.params;
  const bodyRes = await parseStrictBody(
    req,
    AdminPortfolioDecisionStrictSchema,
    'Invalid verification state'
  );
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const res = reviewPortfolioVerification(session, projectId, bodyRes.data.state);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 404 });
  }

  return NextResponse.json({ ok: true, project: res.project });
}
