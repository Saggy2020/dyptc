import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { enforceRateLimit, getRequestIp } from '@/lib/security/sanitize';
import { canViewWorkerPhone, searchWorkers } from '@/lib/services/workers-service';
import { WorkerSearchQuerySchema } from '@/schemas/domain-schemas';

export async function GET(req: NextRequest) {
  const rl = enforceRateLimit(`search:${getRequestIp(req)}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  const sp = req.nextUrl.searchParams;
  const rawQuery: Record<string, unknown> = {};
  for (const [k, v] of sp.entries()) {
    if (v === '') continue;
    if (k === 'hasPortfolio' || k === 'hasOwnTools' || k === 'hasOwnTransport') {
      rawQuery[k] = v === 'true';
    } else {
      rawQuery[k] = v;
    }
  }

  const parsed = WorkerSearchQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid search parameters' },
      { status: 400 }
    );
  }

  const f = parsed.data;
  const workers = searchWorkers({
    q: f.q,
    occupation: f.occupation,
    city: f.city,
    pincode: f.pincode,
    minExp: f.minExp,
    maxWage: f.maxWage,
    minRating: f.minRating,
    availability: f.availability ?? 'all',
    verification: f.verification ?? 'all',
    language: f.language ?? 'all',
    hasPortfolio: f.hasPortfolio ?? false,
    hasOwnTools: f.hasOwnTools ?? false,
    hasOwnTransport: f.hasOwnTransport ?? false,
    lat: f.lat,
    lng: f.lng,
    radiusKm: f.radiusKm,
    sort: f.sort ?? 'best_match',
  });

  const session = await getCurrentSession();

  // Never expose private phone numbers or emails in bulk search without DPDP consent
  const sanitized = workers.map((w) => ({
    ...w,
    email: undefined,
    phone: canViewWorkerPhone(w, session) ? w.phone : undefined,
    latitude:
      w.show_exact_location || session?.id === w.user_id || session?.role === 'admin'
        ? w.latitude
        : Math.round(w.latitude * 100) / 100,
    longitude:
      w.show_exact_location || session?.id === w.user_id || session?.role === 'admin'
        ? w.longitude
        : Math.round(w.longitude * 100) / 100,
  }));

  return NextResponse.json({
    total: sanitized.length,
    workers: sanitized,
  });
}
