import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { resolveModerationReport } from '@/lib/services/trust-service';
import { AdminModerateReportStrictSchema } from '@/schemas/api-schemas';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin verifier role required' }, { status: 403 });
  }

  const { id } = await context.params;
  const bodyRes = await parseStrictBody(
    req,
    AdminModerateReportStrictSchema,
    'Resolution note required'
  );
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const res = resolveModerationReport(
    session,
    id,
    bodyRes.data.status,
    bodyRes.data.resolutionNote,
    bodyRes.data.suspendReportedUser
  );
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 404 });
  }

  return NextResponse.json({ ok: true, report: res.report });
}
