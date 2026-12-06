import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { createDirectHireRequest } from '@/lib/services/jobs-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

const CreateDirectRequestSchema = z.object({
  workerProfileId: z.string().min(1),
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().min(10).max(800),
  city: z.string().trim().min(2).max(60),
  area: z.string().trim().min(2).max(80),
  proposedBudgetInr: z.number().int().min(100).max(2_000_000).optional(),
  preferredDate: z.string().optional(),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const store = getDemoStore();
  if (session.role === 'worker') {
    const worker = getOrCreateWorkerForSession(session);
    return NextResponse.json({
      requests: store.directRequests.filter((d) => d.worker_profile_id === worker.id),
    });
  }

  return NextResponse.json({
    requests: store.directRequests.filter((d) => d.customer_user_id === session.id),
  });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Please sign in as a customer or contractor to send a direct enquiry.' },
      { status: 401 }
    );
  }

  const body = await req.json();
  const parsed = CreateDirectRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid enquiry fields' },
      { status: 400 }
    );
  }

  const res = createDirectHireRequest(session, parsed.data);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 404 });
  }

  return NextResponse.json({ ok: true, request: res.request }, { status: 201 });
}
