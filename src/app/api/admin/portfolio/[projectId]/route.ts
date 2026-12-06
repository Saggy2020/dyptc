import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { reviewPortfolioVerification } from '@/lib/services/trust-service';

const ProjectDecisionSchema = z.object({
  state: z.enum(['admin_verified', 'customer_confirmed', 'unverified']),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ projectId: string }> }
) {
  const session = await getCurrentSession();
  if (!session || session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin verifier role required' }, { status: 403 });
  }

  const { projectId } = await context.params;
  const body = await req.json();
  const parsed = ProjectDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid verification state' }, { status: 400 });
  }

  const res = reviewPortfolioVerification(session, projectId, parsed.data.state);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 404 });
  }

  return NextResponse.json({ ok: true, project: res.project });
}
