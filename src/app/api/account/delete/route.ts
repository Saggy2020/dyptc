import { NextResponse } from 'next/server';
import { clearSessionCookie, getCurrentSession } from '@/lib/auth/session';
import { getDemoStore } from '@/lib/store/demo-store';

/**
 * DPDP Act (India) Right to Erasure handler.
 * Cascades user and worker record removal across store collections and clears the session cookie.
 */
export async function POST() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const store = getDemoStore();
  const ownedWorkerIds = new Set(
    store.workers
      .filter((w) => w.user_id === session.id || w.id === session.workerProfileId)
      .map((w) => w.id)
  );

  store.workers = store.workers.filter((w) => !ownedWorkerIds.has(w.id));
  store.projects = store.projects.filter((p) => !ownedWorkerIds.has(p.worker_profile_id));
  store.workHistory = store.workHistory.filter((h) => !ownedWorkerIds.has(h.worker_profile_id));
  store.earnings = store.earnings.filter((e) => !ownedWorkerIds.has(e.worker_profile_id));
  store.endorsements = store.endorsements.filter(
    (e) => !ownedWorkerIds.has(e.from_worker_id) && !ownedWorkerIds.has(e.to_worker_id)
  );
  store.verifications = store.verifications.filter((v) => !ownedWorkerIds.has(v.worker_profile_id));
  store.applications = store.applications.filter((a) => !ownedWorkerIds.has(a.worker_profile_id));
  store.directRequests = store.directRequests.filter(
    (d) => d.customer_user_id !== session.id && !ownedWorkerIds.has(d.worker_profile_id)
  );
  store.messages = store.messages.filter(
    (m) => m.sender_user_id !== session.id && m.recipient_user_id !== session.id
  );
  store.notifications = store.notifications.filter((n) => n.user_id !== session.id);
  delete store.savedWorkers[session.id];

  await clearSessionCookie();

  return NextResponse.json({
    ok: true,
    erasedWorkerProfiles: ownedWorkerIds.size,
    message:
      'Your account data erasure request under DPDP Act guidelines has been processed and your session cleared.',
    requestedForUserId: session.id,
    processedAt: new Date().toISOString(),
  });
}
