import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit } from '@/lib/security/sanitize';
import { validateAndSanitizeMediaUrl } from '@/lib/security/upload-validation';
import { createJobPost, listJobs } from '@/lib/services/jobs-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { CreateJobStrictSchema } from '@/schemas/api-schemas';
import type { JobStatus, UrgencyLevel } from '@/types/domain';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const session = await getCurrentSession();
  const workerMatch =
    session?.role === 'worker' ? getOrCreateWorkerForSession(session) : null;

  const jobs = listJobs(
    {
      q: sp.get('q') ?? undefined,
      occupation: sp.get('occupation') ?? undefined,
      city: sp.get('city') ?? undefined,
      urgency: (sp.get('urgency') as UrgencyLevel | 'all') ?? 'all',
      status: (sp.get('status') as JobStatus | 'all') ?? 'all',
      lat: sp.get('lat') ? Number(sp.get('lat')) : undefined,
      lng: sp.get('lng') ? Number(sp.get('lng')) : undefined,
      radiusKm: sp.get('radiusKm') ? Number(sp.get('radiusKm')) : undefined,
    },
    workerMatch
  );

  return NextResponse.json({ total: jobs.length, jobs });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Sign in required to post a job' }, { status: 401 });
  }
  if (session.role === 'worker') {
    return NextResponse.json(
      { error: 'Switch to a Customer or Contractor account to post jobs.' },
      { status: 403 }
    );
  }

  const rl = enforceRateLimit(`job-post:${session.id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  try {
    const bodyRes = await parseStrictBody(req, CreateJobStrictSchema, 'Invalid job fields');
    if (!bodyRes.ok) {
      return bodyRes.response;
    }

    const sanitizedPhotos: string[] = [];
    for (const url of bodyRes.data.site_photo_urls ?? []) {
      const check = validateAndSanitizeMediaUrl(url, 'image', 2_500_000);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      sanitizedPhotos.push(check.sanitizedUrl);
    }

    const job = createJobPost(session, {
      ...bodyRes.data,
      site_photo_urls: sanitizedPhotos.length > 0 ? sanitizedPhotos : bodyRes.data.site_photo_urls,
    });
    return NextResponse.json({ ok: true, job }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to create job' }, { status: 500 });
  }
}
