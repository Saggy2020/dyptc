import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { createJobPost, listJobs } from '@/lib/services/jobs-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import type { JobStatus, UrgencyLevel } from '@/types/domain';

const CreateJobSchema = z.object({
  title: z.string().trim().min(5).max(140),
  occupation_slug: z.string().trim().min(1),
  required_skills: z.array(z.string().trim().min(1).max(50)).max(12),
  description: z.string().trim().min(15).max(1500),
  workers_needed: z.number().int().min(1).max(200).default(1),
  city: z.string().trim().min(2).max(60),
  area: z.string().trim().min(2).max(80),
  pincode: z.string().regex(/^\d{6}$/, 'Enter valid 6-digit pincode'),
  budget_type: z.enum(['fixed', 'range', 'per_day']),
  budget_min_inr: z.number().int().min(100).max(5_000_000),
  budget_max_inr: z.number().int().min(100).max(10_000_000),
  duration_label: z.string().trim().min(1).max(40),
  start_date: z.string().min(4).max(20),
  urgency: z.enum(['normal', 'urgent', 'today']),
  preferred_language: z.enum(['en', 'hi', 'mr', 'ta', 'te', 'kn', 'bn', 'gu']).default('hi'),
  site_photo_urls: z.array(z.string().max(2_500_000)).max(4).optional(),
});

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

  try {
    const body = await req.json();
    const parsed = CreateJobSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid job fields' },
        { status: 400 }
      );
    }

    const job = createJobPost(session, parsed.data);
    return NextResponse.json({ ok: true, job }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to create job' }, { status: 500 });
  }
}
