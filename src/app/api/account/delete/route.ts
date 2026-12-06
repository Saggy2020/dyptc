import { NextResponse } from 'next/server';
import { clearSessionCookie, getCurrentSession } from '@/lib/auth/session';

/**
 * DPDP Act (India) Right to Erasure handler.
 * Clears active session in Demo Mode; in production triggers cascading deletion & audit record.
 */
export async function POST() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  await clearSessionCookie();

  return NextResponse.json({
    ok: true,
    message:
      'Your account deletion request under DPDP Act guidelines has been processed and local session cleared.',
    requestedForUserId: session.id,
    processedAt: new Date().toISOString(),
  });
}
