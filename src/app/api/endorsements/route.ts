import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { EndorseStrictSchema } from '@/schemas/api-schemas';

export async function GET(req: NextRequest) {
  const toWorkerId = req.nextUrl.searchParams.get('workerProfileId');
  const store = getDemoStore();
  const list = toWorkerId
    ? store.endorsements.filter((e) => e.to_worker_id === toWorkerId)
    : store.endorsements;
  return NextResponse.json({ endorsements: list });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || session.role !== 'worker') {
    return NextResponse.json(
      { error: 'Sign in with a Worker account to endorse a fellow worker.' },
      { status: 403 }
    );
  }

  const rl = checkRateLimit(`endorse:${session.id}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Endorsement rate limit reached. Try again later.' },
      { status: 429 }
    );
  }

  const bodyRes = await parseStrictBody(req, EndorseStrictSchema, 'Invalid endorsement note');
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const store = getDemoStore();
  const fromWorker = getOrCreateWorkerForSession(session);
  if (fromWorker.id === bodyRes.data.toWorkerProfileId) {
    return NextResponse.json({ error: 'You cannot endorse yourself.' }, { status: 400 });
  }

  const dup = store.endorsements.find(
    (e) =>
      e.from_worker_id === fromWorker.id &&
      e.to_worker_id === bodyRes.data.toWorkerProfileId
  );
  if (dup) {
    return NextResponse.json(
      { error: 'You have already vouched for this worker.' },
      { status: 400 }
    );
  }

  const endorsement = {
    id: `end-${Date.now()}`,
    from_worker_id: fromWorker.id,
    from_worker_name: fromWorker.full_name,
    from_worker_occupation: fromWorker.occupation_en,
    to_worker_id: bodyRes.data.toWorkerProfileId,
    skill_note: bodyRes.data.skillNote,
    relationship: bodyRes.data.relationship,
    created_at: new Date().toISOString(),
  };

  store.endorsements.unshift(endorsement);
  return NextResponse.json({ ok: true, endorsement }, { status: 201 });
}
