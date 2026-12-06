import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { getDemoStore } from '@/lib/store/demo-store';

const UpdateJobStatusSchema = z.object({
  status: z.enum(['open', 'in_progress', 'completed', 'cancelled', 'expired']),
});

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

  const applications = store.applications.filter((a) => a.job_id === job.id);
  return NextResponse.json({ job, applications });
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

  const body = await req.json();
  const parsed = UpdateJobStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  }

  job.status = parsed.data.status;
  return NextResponse.json({ ok: true, job });
}
