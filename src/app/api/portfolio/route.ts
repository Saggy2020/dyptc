import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import {
  addPortfolioProjectForSession,
  getOrCreateWorkerForSession,
} from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

const MediaItemSchema = z.object({
  media_kind: z.enum(['image', 'video']),
  url: z.string().min(5).max(3_500_000),
  is_before_image: z.boolean().default(false),
  is_after_image: z.boolean().default(false),
  caption: z.string().max(200).default(''),
  file_hash_sha256: z.string().max(128).optional(),
  has_exif: z.boolean().optional(),
});

const CreateProjectSchema = z.object({
  title: z.string().trim().min(3).max(120),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().min(10).max(1000),
  project_date: z.string().min(4).max(20),
  location_area: z.string().trim().min(2).max(100),
  duration_label: z.string().trim().min(1).max(40),
  approx_value_inr: z.number().int().min(0).max(50_000_000).optional(),
  materials_tools_used: z.array(z.string().trim().min(1).max(50)).max(15),
  client_or_contractor_name: z.string().trim().max(80).optional(),
  media: z.array(MediaItemSchema).min(1).max(6),
});

export async function GET(req: NextRequest) {
  const workerProfileId = req.nextUrl.searchParams.get('workerProfileId');
  const store = getDemoStore();

  if (workerProfileId) {
    const projects = store.projects.filter((p) => p.worker_profile_id === workerProfileId);
    return NextResponse.json({ projects });
  }

  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ projects: store.projects });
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

  try {
    const body = await req.json();
    const parsed = CreateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid project fields' },
        { status: 400 }
      );
    }

    const result = addPortfolioProjectForSession(session, parsed.data);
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
