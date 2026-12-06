import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { getDemoStore } from '@/lib/store/demo-store';
import { ToggleSavedWorkerStrictSchema } from '@/schemas/api-schemas';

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

  const bodyRes = await parseStrictBody(req, ToggleSavedWorkerStrictSchema, 'Invalid worker ID');
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const store = getDemoStore();
  const current = store.savedWorkers[session.id] ?? [];
  const exists = current.includes(bodyRes.data.workerProfileId);
  const updated = exists
    ? current.filter((id) => id !== bodyRes.data.workerProfileId)
    : [...current, bodyRes.data.workerProfileId];

  store.savedWorkers[session.id] = updated;
  return NextResponse.json({ ok: true, saved: !exists, savedIds: updated });
}
