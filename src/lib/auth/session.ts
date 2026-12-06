import crypto from 'crypto';
import { cookies, headers } from 'next/headers';
import { getSessionSecret, isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { SessionUser } from '@/types/domain';

export const SESSION_COOKIE_NAME = 'kaamsetu_session';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function signPayload(base64Payload: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(base64Payload)
    .digest('base64url');
}

export function createSignedSessionToken(user: SessionUser): string {
  const payload = {
    user,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifySignedSessionToken(token: string | undefined): SessionUser | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expected = signPayload(encoded);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      user: SessionUser;
      exp: number;
    };
    if (!parsed?.user || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed.user;
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const [cookieStore, reqHeaders] = await Promise.all([cookies(), headers()]);
  const forwardedProto = reqHeaders.get('x-forwarded-proto');
  const host = reqHeaders.get('host') ?? '';
  const isLocalHttp = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const isHttps =
    forwardedProto === 'https' ||
    (!isLocalHttp && process.env.NEXT_PUBLIC_APP_URL?.startsWith('https://'));

  const token = createSignedSessionToken(user);
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isHttps),
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const demoToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const demoSession = verifySignedSessionToken(demoToken);
  if (demoSession) {
    return demoSession;
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const meta = user.user_metadata ?? {};
        return {
          id: user.id,
          role: (meta.role as SessionUser['role']) || 'worker',
          fullName: (meta.full_name as string) || 'KAAM-SETU Member',
          phone: user.phone || undefined,
          email: user.email || undefined,
          preferredLanguage: 'en',
          workerId: meta.worker_id as string | undefined,
          city: (meta.city as string) || 'Pune',
          isDemo: false,
          dpdpConsented: true,
        };
      }
    }
  }

  return null;
}
