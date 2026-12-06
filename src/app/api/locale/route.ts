import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isValidLocale, LOCALE_COOKIE_NAME } from '@/i18n/config';

const LocaleSchema = z.object({
  locale: z.string(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LocaleSchema.safeParse(body);
    if (!parsed.success || !isValidLocale(parsed.data.locale)) {
      return NextResponse.json({ error: 'Unsupported locale' }, { status: 400 });
    }

    const res = NextResponse.json({ ok: true, locale: parsed.data.locale });
    res.cookies.set(LOCALE_COOKIE_NAME, parsed.data.locale, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}
