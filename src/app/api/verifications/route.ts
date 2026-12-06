import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { submitVerificationRequest } from '@/lib/services/trust-service';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

const SubmitVerSchema = z.object({
  target_level: z.enum(['level_2', 'level_3']),
  doc_type: z.enum([
    'aadhaar_last4',
    'pan',
    'eshram',
    'voter_id',
    'driving_license',
    'skill_india',
  ]),
  identifier_input: z.string().trim().min(4).max(20),
  submitted_notes: z.string().trim().min(5).max(500),
});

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

  const body = await req.json();
  const parsed = SubmitVerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid verification fields' },
      { status: 400 }
    );
  }

  const res = submitVerificationRequest(session, parsed.data);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, submission: res.submission }, { status: 201 });
}
