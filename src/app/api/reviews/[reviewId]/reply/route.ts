import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { replyToReview } from '@/lib/services/trust-service';
import { ReplyReviewStrictSchema } from '@/schemas/api-schemas';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ reviewId: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { reviewId } = await context.params;
  const bodyRes = await parseStrictBody(
    req,
    ReplyReviewStrictSchema,
    'Enter a valid reply (3–400 chars)'
  );
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const res = replyToReview(session, reviewId, bodyRes.data.reply);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 403 });
  }

  return NextResponse.json({ ok: true, review: res.review });
}
