import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { canViewWorkerPhone, getWorkerDetails } from '@/lib/services/workers-service';
import { maskPhoneNumber } from '@/lib/utils';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ workerId: string }> }
) {
  const { workerId } = await context.params;
  const [details, session] = await Promise.all([
    Promise.resolve(getWorkerDetails(workerId)),
    getCurrentSession(),
  ]);

  if (!details) {
    return NextResponse.json({ error: 'Worker not found' }, { status: 404 });
  }

  const canSeeContact = canViewWorkerPhone(details.worker, session);

  return NextResponse.json({
    ...details,
    worker: {
      ...details.worker,
      phone: canSeeContact ? details.worker.phone : maskPhoneNumber(details.worker.phone),
      phoneVisible: canSeeContact,
    },
  });
}
