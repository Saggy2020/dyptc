import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

const EndorseSchema = z.object({
  toWorkerProfileId: z.string().min(1),
  skillNote: z.string().trim().min(6).max(300),
  relationship: z.string().trim().max(40).default('site_teammate'),
});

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

  const body = await req.json();
  const parsed = EndorseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid endorsement note' },
      { status: 400 }
    );
  }

  const store = getDemoStore();
  const fromWorker = getOrCreateWorkerForSession(session);
  if (fromWorker.id === parsed.data.toWorkerProfileId) {
    return NextResponse.json({ error: 'You cannot endorse yourself.' }, { status: 400 });
  }

  const dup = store.endorsements.find(
    (e) =>
      e.from_worker_id === fromWorker.id &&
      e.to_worker_id === parsed.data.toWorkerProfileId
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
    to_worker_id: parsed.data.toWorkerProfileId,
    skill_note: parsed.data.skillNote,
    relationship: parsed.data.relationship,
    created_at: new Date().toISOString(),
  };

  store.endorsements.unshift(endorsement);
  return NextResponse.json({ ok: true, endorsement }, { status: 201 });
}
