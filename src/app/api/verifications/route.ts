import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit } from '@/lib/security/sanitize';
import { submitVerificationRequest } from '@/lib/services/trust-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { SubmitVerStrictSchema } from '@/schemas/api-schemas';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const store = getDemoStore();
  if (session.role === 'admin') {
    return NextResponse.json({ verifications: store.verifications });
  }

  const worker = getOrCreateWorkerForSession(session);
  const mine = store.verifications.filter((v) => v.worker_profile_id === worker.id);
  return NextResponse.json({ verifications: mine, workerLevel: worker.verification_level });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || session.role !== 'worker') {
    return NextResponse.json({ error: 'Worker account required' }, { status: 403 });
  }

  const rl = enforceRateLimit(`ver-submit:${session.id}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  const bodyRes = await parseStrictBody(
    req,
    SubmitVerStrictSchema,
    'Invalid verification fields'
  );
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const res = submitVerificationRequest(session, bodyRes.data);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, submission: res.submission }, { status: 201 });
}
