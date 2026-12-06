import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { submitAbuseReport } from '@/lib/services/trust-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { CreateReportStrictSchema } from '@/schemas/api-schemas';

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

  const bodyRes = await parseStrictBody(
    req,
    CreateReportStrictSchema,
    'Invalid report fields'
  );
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const report = submitAbuseReport(session, bodyRes.data);
  return NextResponse.json({ ok: true, report }, { status: 201 });
}
