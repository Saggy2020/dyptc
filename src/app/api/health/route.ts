import { NextResponse } from 'next/server';
import { getPlatformImpactSummary } from '@/data/seed';
import { isDemoMode, isGeminiConfigured, isSupabaseConfigured } from '@/lib/env';

export async function GET() {
  const impact = getPlatformImpactSummary();

  return NextResponse.json(
    {
      status: 'ok',
      app: 'KAAM-SETU',
      phase: 6,
      mode: isDemoMode() ? 'demo' : 'supabase',
      supabaseConfigured: isSupabaseConfigured(),
      aiConfigured: isGeminiConfigured(),
      seededMetrics: {
        workers: impact.totalWorkers,
        jobs: impact.totalJobsCount,
        cities: impact.citiesCount,
        trades: impact.tradesCount,
      },
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
