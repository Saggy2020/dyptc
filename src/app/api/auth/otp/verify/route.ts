import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { WORKERS_SEED } from '@/data/seed';
import { DEFAULT_LOCALE, isValidLocale, LOCALE_COOKIE_NAME } from '@/i18n/config';
import { setSessionCookie } from '@/lib/auth/session';
import { isDemoMode, isSupabaseConfigured } from '@/lib/env';
import { parseStrictBody } from '@/lib/security/api-guard';
import {
  clearOtpFailures,
  isOtpLockedOut,
  recordOtpFailure,
} from '@/lib/security/otp-guard';
import { enforceRateLimit, getRequestIp } from '@/lib/security/sanitize';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { generateWorkerId } from '@/lib/utils';
import { VerifyOtpSchema } from '@/schemas/api-schemas';
import type { SessionUser } from '@/types/domain';

const CITY_STATE_MAP: Record<string, string> = {
  pune: 'MH',
  mumbai: 'MH',
  nashik: 'MH',
  nagpur: 'MH',
  delhi: 'DL',
  noida: 'UP',
  gurugram: 'HR',
  bengaluru: 'KA',
  jaipur: 'RJ',
};

export async function POST(req: NextRequest) {
  try {
    const ip = getRequestIp(req);
    const rl = enforceRateLimit(`otp-verify:${ip}`, 15, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: rl.error }, { status: 429 });
    }

    const bodyRes = await parseStrictBody(req, VerifyOtpSchema, 'Invalid verification fields');
    if (!bodyRes.ok) {
      return bodyRes.response;
    }

    const { channel, phone, email, otp, role, fullName, city } = bodyRes.data;
    const normalizedPhone = phone ? `+91${phone.replace(/\D/g, '').slice(-10)}` : undefined;
    const lockKey = `${ip}:${normalizedPhone ?? email?.toLowerCase() ?? 'unknown'}`;

    const lockStatus = isOtpLockedOut(lockKey);
    if (lockStatus.locked) {
      return NextResponse.json(
        {
          error: `Too many invalid OTP attempts. Locked for ${Math.ceil(
            lockStatus.retryAfterSec / 60
          )} minutes.`,
        },
        { status: 429 }
      );
    }

    if (!isDemoMode()) {
      if (!isSupabaseConfigured()) {
        return NextResponse.json(
          { error: 'OTP authentication provider is unavailable.' },
          { status: 503 }
        );
      }
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json(
          { error: 'Authentication service unavailable.' },
          { status: 503 }
        );
      }
      const { data, error } =
        channel === 'phone' && normalizedPhone
          ? await supabase.auth.verifyOtp({
              phone: normalizedPhone,
              token: otp,
              type: 'sms',
            })
          : await supabase.auth.verifyOtp({
              email: email ?? '',
              token: otp,
              type: 'email',
            });

      if (error || !data.user) {
        const failRes = recordOtpFailure(lockKey);
        return NextResponse.json(
          { error: error?.message ?? 'Invalid OTP code' },
          { status: failRes.locked ? 429 : 401 }
        );
      }

      clearOtpFailures(lockKey);
      const stateCode = CITY_STATE_MAP[city.toLowerCase()] ?? 'IN';
      const workerId = role === 'worker' ? generateWorkerId(stateCode, 26) : undefined;
      await supabase.auth.updateUser({
        data: { full_name: fullName, role, city, worker_id: workerId },
      });

      return NextResponse.json({ ok: true, mode: 'supabase', workerId });
    }

    // Explicit Demo Mode verification (OTP "123456")
    if (otp !== '123456') {
      const failRes = recordOtpFailure(lockKey);
      if (failRes.locked) {
        return NextResponse.json(
          { error: 'Too many invalid OTP attempts. Account temporarily locked for 15 minutes.' },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: `Invalid Demo OTP. Please enter 123456 (${failRes.attemptsRemaining} tries left).` },
        { status: 401 }
      );
    }

    clearOtpFailures(lockKey);

    const cookieStore = await cookies();
    const localeCookie = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
    const preferredLanguage = isValidLocale(localeCookie) ? localeCookie : DEFAULT_LOCALE;

    const existingSeedWorker = normalizedPhone
      ? WORKERS_SEED.find((w) => w.phone === normalizedPhone)
      : undefined;

    const stateCode = CITY_STATE_MAP[city.toLowerCase()] ?? 'MH';
    const workerId =
      role === 'worker'
        ? existingSeedWorker?.worker_id ?? generateWorkerId(stateCode, 26)
        : undefined;

    const sessionUser: SessionUser = {
      id: existingSeedWorker?.user_id ?? `demo-${Date.now()}`,
      role,
      fullName: existingSeedWorker?.full_name ?? fullName,
      phone: normalizedPhone,
      email: email || undefined,
      preferredLanguage,
      workerId,
      workerProfileId: existingSeedWorker?.id,
      city: existingSeedWorker?.city ?? city,
      isDemo: true,
      dpdpConsented: true,
    };

    await setSessionCookie(sessionUser);

    return NextResponse.json({
      ok: true,
      mode: 'demo',
      user: sessionUser,
    });
  } catch {
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}
