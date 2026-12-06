import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { replyToReview } from '@/lib/services/trust-service';

const ReplySchema = z.object({
  reply: z.string().trim().min(3).max(400),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ reviewId: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { reviewId } = await context.params;
  const body = await req.json();
  const parsed = ReplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a valid reply (3–400 chars)' }, { status: 400 });
  }

  const res = replyToReview(session, reviewId, parsed.data.reply);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 403 });
  }

  return NextResponse.json({ ok: true, review: res.review });
}
