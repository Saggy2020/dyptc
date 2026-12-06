import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { applyToJob } from '@/lib/services/jobs-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

const ApplySchema = z.object({
  jobId: z.string().min(1),
  note: z.string().trim().max(400).optional(),
  proposedRateInr: z.number().int().min(100).max(5_000_000).optional(),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const store = getDemoStore();
  if (session.role === 'worker') {
    const worker = getOrCreateWorkerForSession(session);
    const applications = store.applications.filter((a) => a.worker_profile_id === worker.id);
    return NextResponse.json({ applications });
  }

  const myJobIds = new Set(
    store.jobs.filter((j) => j.poster_user_id === session.id).map((j) => j.id)
  );
  const applications = store.applications.filter((a) => myJobIds.has(a.job_id));
  return NextResponse.json({ applications });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Please sign in as a worker to apply' }, { status: 401 });
  }
  if (session.role !== 'worker') {
    return NextResponse.json({ error: 'Only worker accounts can apply for jobs' }, { status: 403 });
  }

  const body = await req.json();
  const parsed = ApplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid application data' },
      { status: 400 }
    );
  }

  const result = applyToJob(session, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, application: result.application }, { status: 201 });
}
