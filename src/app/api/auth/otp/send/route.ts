import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isDemoMode, isSupabaseConfigured } from '@/lib/env';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit, getRequestIp } from '@/lib/security/sanitize';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const SendOtpSchema = z
  .object({
    channel: z.enum(['phone', 'email']),
    phone: z.string().trim().max(24).optional(),
    email: z.string().trim().email().optional(),
    dpdpConsent: z.literal(true, {
      message: 'DPDP consent is required to continue.',
    }),
  })
  .strict()
  .refine(
    (d) =>
      (d.channel === 'phone' && d.phone && /^[6-9]\d{9}$/.test(d.phone.replace(/\D/g, '').slice(-10))) ||
      (d.channel === 'email' && Boolean(d.email)),
    { message: 'Enter a valid 10-digit Indian mobile number or email address.' }
  );

export async function POST(req: NextRequest) {
  try {
    const ip = getRequestIp(req);
    const rl = enforceRateLimit(`otp-send:${ip}`, 10, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: rl.error }, { status: 429 });
    }

    const bodyRes = await parseStrictBody(req, SendOtpSchema, 'Invalid input');
    if (!bodyRes.ok) {
      return bodyRes.response;
    }

    const { channel, phone, email } = bodyRes.data;
    const normalizedPhone = phone ? `+91${phone.replace(/\D/g, '').slice(-10)}` : undefined;

    if (!isDemoMode()) {
      if (!isSupabaseConfigured()) {
        return NextResponse.json(
          { error: 'OTP authentication provider is not configured.' },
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
      const { error } =
        channel === 'phone' && normalizedPhone
          ? await supabase.auth.signInWithOtp({ phone: normalizedPhone })
          : await supabase.auth.signInWithOtp({ email: email! });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, mode: 'supabase' });
    }

    return NextResponse.json({
      ok: true,
      mode: 'demo',
      target: channel === 'phone' ? normalizedPhone : email,
      demoOtpHint: '123456',
    });
  } catch {
    return NextResponse.json({ error: 'Unable to send OTP' }, { status: 500 });
  }
}
