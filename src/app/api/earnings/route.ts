import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit } from '@/lib/security/sanitize';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { AddEarningStrictSchema } from '@/schemas/api-schemas';

export async function GET() {
  const session = await getCurrentSession();
  if (!session || session.role !== 'worker') {
    return NextResponse.json({ earnings: [], totalInr: 0 });
  }

  const store = getDemoStore();
  const worker = getOrCreateWorkerForSession(session);
  const earnings = store.earnings.filter((e) => e.worker_profile_id === worker.id);
  const totalInr = earnings.reduce((acc, e) => acc + e.amount_inr, 0);

  return NextResponse.json({ earnings, totalInr });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || session.role !== 'worker') {
    return NextResponse.json({ error: 'Worker account required' }, { status: 403 });
  }

  const rl = enforceRateLimit(`earnings:${session.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  const bodyRes = await parseStrictBody(req, AddEarningStrictSchema, 'Invalid earning entry');
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const store = getDemoStore();
  const worker = getOrCreateWorkerForSession(session);
  const entry = {
    id: `earn-${Date.now()}`,
    worker_profile_id: worker.id,
    title: bodyRes.data.title,
    client_name: bodyRes.data.client_name,
    amount_inr: bodyRes.data.amount_inr,
    date: bodyRes.data.date,
    source: 'self_reported' as const,
  };

  store.earnings.unshift(entry);
  return NextResponse.json({ ok: true, entry }, { status: 201 });
}
