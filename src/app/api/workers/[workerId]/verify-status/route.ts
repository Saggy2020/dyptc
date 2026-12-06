import { NextRequest, NextResponse } from 'next/server';
import { getDemoStore } from '@/lib/store/demo-store';
import { getWorkerDetails } from '@/lib/services/workers-service';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ workerId: string }> }
) {
  const { workerId } = await context.params;
  const details = getWorkerDetails(workerId);

  if (!details) {
    return NextResponse.json(
      {
        found: false,
        status: 'invalid',
        message: 'No worker identity matches this QR / Worker ID.',
      },
      { status: 404 }
    );
  }

  const store = getDemoStore();
  store.qrScansCount[details.worker.id] = (store.qrScansCount[details.worker.id] ?? 0) + 1;

  return NextResponse.json({
    found: true,
    status: details.liveStatus, // 'valid' | 'suspended' | 'unverified'
    workerId: details.worker.worker_id,
    fullName: details.worker.full_name,
    avatarUrl: details.worker.avatar_url,
    occupation: details.worker.occupation_en,
    city: details.worker.city,
    area: details.worker.area,
    verificationLevel: details.worker.verification_level,
    bharosaScore: details.worker.bharosa_score,
    ratingAvg: details.worker.rating_avg,
    portfolioCount: details.worker.portfolio_count,
    jobsCompleted: details.worker.jobs_completed_count,
    qrScansCount: store.qrScansCount[details.worker.id],
    checkedAt: new Date().toISOString(),
  });
}
