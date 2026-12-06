import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit } from '@/lib/security/sanitize';
import { validateAndSanitizeMediaUrl } from '@/lib/security/upload-validation';
import {
  addPortfolioProjectForSession,
  getOrCreateWorkerForSession,
} from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { CreateProjectStrictSchema } from '@/schemas/api-schemas';

export async function GET(req: NextRequest) {
  const workerProfileId = req.nextUrl.searchParams.get('workerProfileId');
  const store = getDemoStore();

  if (workerProfileId) {
    const projects = store.projects.filter((p) => p.worker_profile_id === workerProfileId);
    return NextResponse.json({ projects });
  }

  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const worker = getOrCreateWorkerForSession(session);
  const projects = store.projects.filter((p) => p.worker_profile_id === worker.id);
  return NextResponse.json({ projects, workerId: worker.worker_id });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (session.role !== 'worker') {
    return NextResponse.json({ error: 'Only workers can add portfolio projects' }, { status: 403 });
  }

  const rl = enforceRateLimit(`portfolio-upload:${session.id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  try {
    const bodyRes = await parseStrictBody(req, CreateProjectStrictSchema, 'Invalid project fields');
    if (!bodyRes.ok) {
      return bodyRes.response;
    }

    const sanitizedMedia = [];
    for (const item of bodyRes.data.media) {
      const check = validateAndSanitizeMediaUrl(item.url, item.media_kind);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      sanitizedMedia.push({
        ...item,
        url: check.sanitizedUrl,
      });
    }

    const result = addPortfolioProjectForSession(session, {
      ...bodyRes.data,
      media: sanitizedMedia,
    });
    return NextResponse.json({
      ok: true,
      project: result.project,
      authenticity: {
        duplicateFlagged: result.duplicateFlagged,
        exifWarning: result.exifWarning,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Unable to save portfolio project' }, { status: 500 });
  }
}
