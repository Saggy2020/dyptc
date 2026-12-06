import { NextRequest, NextResponse } from 'next/server';
import { searchWorkers } from '@/lib/services/workers-service';
import type { AvailabilityStatus, LanguageCode, VerificationLevel } from '@/types/domain';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;

  const latParam = sp.get('lat');
  const lngParam = sp.get('lng');
  const lat = latParam ? Number(latParam) : undefined;
  const lng = lngParam ? Number(lngParam) : undefined;

  const workers = searchWorkers({
    q: sp.get('q') ?? undefined,
    occupation: sp.get('occupation') ?? undefined,
    city: sp.get('city') ?? undefined,
    pincode: sp.get('pincode') ?? undefined,
    minExp: sp.get('minExp') ? Number(sp.get('minExp')) : undefined,
    maxWage: sp.get('maxWage') ? Number(sp.get('maxWage')) : undefined,
    minRating: sp.get('minRating') ? Number(sp.get('minRating')) : undefined,
    availability: (sp.get('availability') as AvailabilityStatus | 'all') ?? 'all',
    verification: (sp.get('verification') as VerificationLevel | 'all') ?? 'all',
    language: (sp.get('language') as LanguageCode | 'all') ?? 'all',
    hasPortfolio: sp.get('hasPortfolio') === 'true',
    hasOwnTools: sp.get('hasOwnTools') === 'true',
    hasOwnTransport: sp.get('hasOwnTransport') === 'true',
    lat: Number.isFinite(lat) ? lat : undefined,
    lng: Number.isFinite(lng) ? lng : undefined,
    radiusKm: sp.get('radiusKm') ? Number(sp.get('radiusKm')) : undefined,
    sort:
      (sp.get('sort') as
        | 'best_match'
        | 'nearest'
        | 'highest_rated'
        | 'most_experienced'
        | 'recently_active') ?? 'best_match',
  });

  // Never expose private phone numbers in bulk search unless show_phone_public is true
  const sanitized = workers.map((w) => ({
    ...w,
    phone: w.show_phone_public ? w.phone : undefined,
  }));

  return NextResponse.json({
    total: sanitized.length,
    workers: sanitized,
  });
}
