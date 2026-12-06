import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { validateAndSanitizeMediaUrl } from '@/lib/security/upload-validation';
import { submitVerifiedReview } from '@/lib/services/trust-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { CreateReviewStrictSchema } from '@/schemas/api-schemas';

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

  const bodyRes = await parseStrictBody(
    req,
    CreateReviewStrictSchema,
    'Invalid review fields'
  );
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const sanitizedPhotos: string[] = [];
  for (const url of bodyRes.data.photo_urls ?? []) {
    const check = validateAndSanitizeMediaUrl(url, 'image', 2_500_000);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    sanitizedPhotos.push(check.sanitizedUrl);
  }

  const res = submitVerifiedReview(session, {
    ...bodyRes.data,
    photo_urls: sanitizedPhotos.length > 0 ? sanitizedPhotos : bodyRes.data.photo_urls,
  });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, review: res.review }, { status: 201 });
}
