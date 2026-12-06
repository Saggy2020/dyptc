import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { transitionApplicationStatus } from '@/lib/services/jobs-service';

const UpdateAppSchema = z.object({
  status: z.enum([
    'applied',
    'shortlisted',
    'interview_call',
    'hired',
    'completed',
    'rejected',
    'withdrawn',
  ]),
  note: z.string().trim().max(300).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ appId: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { appId } = await context.params;
  const body = await req.json();
  const parsed = UpdateAppSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid status transition' }, { status: 400 });
  }

  const res = transitionApplicationStatus(session, appId, parsed.data.status, parsed.data.note);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 403 });
  }

  return NextResponse.json({ ok: true, application: res.application });
}
