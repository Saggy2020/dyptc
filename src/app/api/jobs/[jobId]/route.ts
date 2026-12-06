import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { UpdateJobStatusStrictSchema } from '@/schemas/api-schemas';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await context.params;
  const store = getDemoStore();
  const job = store.jobs.find((j) => j.id === jobId);
  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }

  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ job, applications: [] });
  }

  if (job.poster_user_id === session.id || session.role === 'admin') {
    const applications = store.applications.filter((a) => a.job_id === job.id);
    return NextResponse.json({ job, applications });
  }

  if (session.role === 'worker') {
    const worker = getOrCreateWorkerForSession(session);
    const ownApplications = store.applications.filter(
      (a) => a.job_id === job.id && a.worker_profile_id === worker.id
    );
    return NextResponse.json({ job, applications: ownApplications });
  }

  return NextResponse.json({ job, applications: [] });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { jobId } = await context.params;
  const store = getDemoStore();
  const job = store.jobs.find((j) => j.id === jobId);
  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }
  if (job.poster_user_id !== session.id && session.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized to update this job' }, { status: 403 });
  }

  const bodyRes = await parseStrictBody(req, UpdateJobStatusStrictSchema, 'Invalid status');
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  job.status = bodyRes.data.status;
  return NextResponse.json({ ok: true, job });
}
