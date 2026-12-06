import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { getDemoStore } from '@/lib/store/demo-store';

const ToggleSchema = z.object({
  workerProfileId: z.string().min(1),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ savedIds: [] });
  }
  const store = getDemoStore();
  return NextResponse.json({ savedIds: store.savedWorkers[session.id] ?? [] });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Sign in to save workers' }, { status: 401 });
  }

  const body = await req.json();
  const parsed = ToggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid worker ID' }, { status: 400 });
  }

  const store = getDemoStore();
  const current = store.savedWorkers[session.id] ?? [];
  const exists = current.includes(parsed.data.workerProfileId);
  const updated = exists
    ? current.filter((id) => id !== parsed.data.workerProfileId)
    : [...current, parsed.data.workerProfileId];

  store.savedWorkers[session.id] = updated;
  return NextResponse.json({ ok: true, saved: !exists, savedIds: updated });
}
