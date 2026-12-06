import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit } from '@/lib/security/sanitize';
import { createDirectHireRequest } from '@/lib/services/jobs-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { CreateDirectRequestStrictSchema } from '@/schemas/api-schemas';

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

  const rl = enforceRateLimit(`direct-req:${session.id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  const bodyRes = await parseStrictBody(
    req,
    CreateDirectRequestStrictSchema,
    'Invalid enquiry fields'
  );
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const res = createDirectHireRequest(session, bodyRes.data);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 404 });
  }

  return NextResponse.json({ ok: true, request: res.request }, { status: 201 });
}
