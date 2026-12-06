import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

const AddEarningSchema = z.object({
  title: z.string().trim().min(3).max(120),
  client_name: z.string().trim().min(2).max(80),
  amount_inr: z.number().int().min(50).max(5_000_000),
  date: z.string().min(4).max(20),
});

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

  const body = await req.json();
  const parsed = AddEarningSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid earning entry' },
      { status: 400 }
    );
  }

  const store = getDemoStore();
  const worker = getOrCreateWorkerForSession(session);
  const entry = {
    id: `earn-${Date.now()}`,
    worker_profile_id: worker.id,
    title: parsed.data.title,
    client_name: parsed.data.client_name,
    amount_inr: parsed.data.amount_inr,
    date: parsed.data.date,
    source: 'self_reported' as const,
  };

  store.earnings.unshift(entry);
  return NextResponse.json({ ok: true, entry }, { status: 201 });
}
