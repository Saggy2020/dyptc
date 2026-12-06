import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { WORKERS_SEED } from '@/data/seed';
import { DEFAULT_LOCALE, isValidLocale, LOCALE_COOKIE_NAME } from '@/i18n/config';
import { setSessionCookie } from '@/lib/auth/session';
import { isDemoMode, isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { generateWorkerId } from '@/lib/utils';
import type { SessionUser } from '@/types/domain';

const VerifyOtpSchema = z.object({
  channel: z.enum(['phone', 'email']),
  phone: z.string().optional(),
  email: z.string().optional(),
  otp: z.string().trim().min(4).max(8),
  role: z.enum(['worker', 'customer', 'contractor']),
  fullName: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(60).default('Pune'),
});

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
    const body = await req.json();
    const parsed = VerifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid verification fields' },
        { status: 400 }
      );
    }

    const { channel, phone, email, otp, role, fullName, city } = parsed.data;
    const normalizedPhone = phone ? `+91${phone.replace(/\D/g, '').slice(-10)}` : undefined;

    if (!isDemoMode() && isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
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
          return NextResponse.json(
            { error: error?.message ?? 'Invalid OTP code' },
            { status: 401 }
          );
        }

        const stateCode = CITY_STATE_MAP[city.toLowerCase()] ?? 'IN';
        const workerId = role === 'worker' ? generateWorkerId(stateCode, 26) : undefined;
        await supabase.auth.updateUser({
          data: { full_name: fullName, role, city, worker_id: workerId },
        });

        return NextResponse.json({ ok: true, mode: 'supabase', workerId });
      }
    }

    // Demo Mode verification (OTP "123456")
    if (otp !== '123456') {
      return NextResponse.json(
        { error: 'Invalid Demo OTP. Please enter 123456.' },
        { status: 401 }
      );
    }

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
