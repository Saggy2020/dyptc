import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { submitVerifiedReview } from '@/lib/services/trust-service';
import { getDemoStore } from '@/lib/store/demo-store';

const CreateReviewSchema = z.object({
  applicationId: z.string().optional(),
  directRequestId: z.string().optional(),
  quality: z.number().int().min(1).max(5),
  punctuality: z.number().int().min(1).max(5),
  behaviour: z.number().int().min(1).max(5),
  safety: z.number().int().min(1).max(5),
  value_for_money: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10).max(800),
  photo_urls: z.array(z.string().max(2_500_000)).max(3).optional(),
});

export async function GET(req: NextRequest) {
  const workerProfileId = req.nextUrl.searchParams.get('workerProfileId');
  const store = getDemoStore();
  const reviews = workerProfileId
    ? store.reviews.filter((r) => r.worker_profile_id === workerProfileId)
    : store.reviews;
  return NextResponse.json({ reviews });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const rl = checkRateLimit(`review:${session.id}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait before submitting another review.' },
      { status: 429 }
    );
  }

  const body = await req.json();
  const parsed = CreateReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid review fields' },
      { status: 400 }
    );
  }

  const res = submitVerifiedReview(session, parsed.data);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, review: res.review }, { status: 201 });
}
