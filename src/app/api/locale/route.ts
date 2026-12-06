import { NextRequest, NextResponse } from 'next/server';
import { isValidLocale, LOCALE_COOKIE_NAME } from '@/i18n/config';
import { parseStrictBody } from '@/lib/security/api-guard';
import { LocaleStrictSchema } from '@/schemas/api-schemas';

export async function POST(req: NextRequest) {
  const bodyRes = await parseStrictBody(req, LocaleStrictSchema, 'Unsupported locale');
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  if (!isValidLocale(bodyRes.data.locale)) {
    return NextResponse.json({ error: 'Unsupported locale' }, { status: 400 });
  }

  const res = NextResponse.json({ ok: true, locale: bodyRes.data.locale });
  res.cookies.set(LOCALE_COOKIE_NAME, bodyRes.data.locale, {
    httpOnly: false,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
