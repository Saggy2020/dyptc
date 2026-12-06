import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { submitAbuseReport } from '@/lib/services/trust-service';
import { getDemoStore } from '@/lib/store/demo-store';

const CreateReportSchema = z.object({
  reportedUserId: z.string().optional(),
  reportedWorkerIdCode: z.string().optional(),
  reportedJobId: z.string().optional(),
  targetLabel: z.string().trim().min(2).max(120),
  reason: z.enum([
    'fake_profile',
    'stock_or_stolen_photos',
    'misconduct',
    'non_payment',
    'harassment',
    'unsafe_site',
    'spam',
  ]),
  details: z.string().trim().min(10).max(1000),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const store = getDemoStore();
  if (session.role === 'admin') {
    return NextResponse.json({ reports: store.reports });
  }
  return NextResponse.json({
    reports: store.reports.filter((r) => r.reporter_user_id === session.id),
  });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Sign in required to submit a report' }, { status: 401 });
  }

  const rl = checkRateLimit(`report:${session.id}`, 6, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many reports. Try again shortly.' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = CreateReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid report fields' },
      { status: 400 }
    );
  }

  const report = submitAbuseReport(session, parsed.data);
  return NextResponse.json({ ok: true, report }, { status: 201 });
}
