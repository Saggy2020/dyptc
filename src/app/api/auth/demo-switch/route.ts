import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { CUSTOMERS_AND_ADMIN_SEED, WORKERS_SEED } from '@/data/seed';
import { DEFAULT_LOCALE, isValidLocale, LOCALE_COOKIE_NAME } from '@/i18n/config';
import { setSessionCookie } from '@/lib/auth/session';
import { isDemoMode } from '@/lib/env';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit, getRequestIp } from '@/lib/security/sanitize';
import { DemoSwitchSchema } from '@/schemas/api-schemas';
import type { SessionUser } from '@/types/domain';

export async function POST(req: NextRequest) {
  if (!isDemoMode()) {
    return NextResponse.json(
      { error: 'Demo persona switching is disabled outside Demo Mode.' },
      { status: 403 }
    );
  }

  const rl = enforceRateLimit(`demo-switch:${getRequestIp(req)}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  try {
    const bodyRes = await parseStrictBody(req, DemoSwitchSchema, 'Invalid persona');
    if (!bodyRes.ok) {
      return bodyRes.response;
    }

    const cookieStore = await cookies();
    const localeCookie = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
    const preferredLanguage = isValidLocale(localeCookie) ? localeCookie : DEFAULT_LOCALE;

    let sessionUser: SessionUser;

    if (bodyRes.data.persona === 'worker') {
      const worker = WORKERS_SEED[0]!; // Ramesh Kamble (KS-MH-26-A7K2P9)
      sessionUser = {
        id: worker.user_id,
        role: 'worker',
        fullName: worker.full_name,
        phone: worker.phone,
        email: worker.email,
        preferredLanguage,
        workerId: worker.worker_id,
        workerProfileId: worker.id,
        city: worker.city,
        isDemo: true,
        dpdpConsented: true,
      };
    } else {
      const match =
        CUSTOMERS_AND_ADMIN_SEED.find((c) => c.role === bodyRes.data.persona) ??
        CUSTOMERS_AND_ADMIN_SEED[0]!;
      sessionUser = {
        id: match.user_id,
        role: match.role,
        fullName: match.full_name,
        phone: match.phone,
        email: match.email,
        preferredLanguage,
        city: match.city,
        isDemo: true,
        dpdpConsented: true,
      };
    }

    await setSessionCookie(sessionUser);
    return NextResponse.json({ ok: true, user: sessionUser });
  } catch {
    return NextResponse.json({ error: 'Failed to switch demo account' }, { status: 500 });
  }
}
