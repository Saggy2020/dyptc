import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isDemoMode, isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const SendOtpSchema = z
  .object({
    channel: z.enum(['phone', 'email']),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    dpdpConsent: z.literal(true, {
      errorMap: () => ({ message: 'DPDP consent is required to continue.' }),
    }),
  })
  .refine(
    (d) =>
      (d.channel === 'phone' && d.phone && /^[6-9]\d{9}$/.test(d.phone.replace(/\D/g, '').slice(-10))) ||
      (d.channel === 'email' && Boolean(d.email)),
    { message: 'Enter a valid 10-digit Indian mobile number or email address.' }
  );

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SendOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid input' },
        { status: 400 }
      );
    }

    const { channel, phone, email } = parsed.data;
    const normalizedPhone = phone ? `+91${phone.replace(/\D/g, '').slice(-10)}` : undefined;

    if (!isDemoMode() && isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { error } =
          channel === 'phone' && normalizedPhone
            ? await supabase.auth.signInWithOtp({ phone: normalizedPhone })
            : await supabase.auth.signInWithOtp({ email: email! });

        if (error) {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }
        return NextResponse.json({ ok: true, mode: 'supabase' });
      }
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
