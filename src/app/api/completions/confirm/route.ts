import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { confirmJobCompletion } from '@/lib/services/trust-service';

const ConfirmSchema = z
  .object({
    applicationId: z.string().optional(),
    directRequestId: z.string().optional(),
  })
  .refine((d) => Boolean(d.applicationId || d.directRequestId), {
    message: 'applicationId or directRequestId is required',
  });

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await req.json();
  const parsed = ConfirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid completion request' }, { status: 400 });
  }

  const res = confirmJobCompletion(session, parsed.data);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json(res);
}
