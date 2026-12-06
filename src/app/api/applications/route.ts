import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit } from '@/lib/security/sanitize';
import { applyToJob } from '@/lib/services/jobs-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { ApplyJobStrictSchema } from '@/schemas/api-schemas';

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

  const rl = enforceRateLimit(`job-apply:${session.id}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  const bodyRes = await parseStrictBody(req, ApplyJobStrictSchema, 'Invalid application data');
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const result = applyToJob(session, bodyRes.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, application: result.application }, { status: 201 });
}
