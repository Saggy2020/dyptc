import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { transitionDirectRequestStatus } from '@/lib/services/jobs-service';

const UpdateDirectReqSchema = z.object({
  status: z.enum(['pending', 'accepted', 'declined', 'completed', 'cancelled']),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ reqId: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { reqId } = await context.params;
  const body = await req.json();
  const parsed = UpdateDirectReqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  const res = transitionDirectRequestStatus(session, reqId, parsed.data.status);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 403 });
  }

  return NextResponse.json({ ok: true, request: res.request });
}
