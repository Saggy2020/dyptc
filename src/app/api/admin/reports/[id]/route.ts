import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { resolveModerationReport } from '@/lib/services/trust-service';

const ModerateSchema = z.object({
  status: z.enum(['under_review', 'resolved', 'dismissed']),
  resolutionNote: z.string().trim().min(3).max(400),
  suspendReportedUser: z.boolean().default(false),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin verifier role required' }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = ModerateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Resolution note required' },
      { status: 400 }
    );
  }

  const res = resolveModerationReport(
    session,
    id,
    parsed.data.status,
    parsed.data.resolutionNote,
    parsed.data.suspendReportedUser
  );
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 404 });
  }

  return NextResponse.json({ ok: true, report: res.report });
}
