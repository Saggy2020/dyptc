import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import {
  getOrCreateWorkerForSession,
  updateWorkerForSession,
} from '@/lib/services/workers-service';
import { computeProfileCompleteness } from '@/lib/utils';

const ProfileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(80),
  avatar_url: z.string().max(1_500_000).optional(),
  age: z.number().int().min(18).max(85).optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  occupation_slug: z.string().trim().min(1),
  custom_occupation: z.string().trim().max(80).optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(15),
  specialisations: z.array(z.string().trim().min(1).max(60)).max(12),
  years_experience: z.number().min(0).max(60),
  languages_spoken: z.array(z.enum(['en', 'hi', 'mr', 'ta', 'te', 'kn', 'bn', 'gu'])).min(1),
  city: z.string().trim().min(2).max(60),
  area: z.string().trim().min(2).max(80),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  service_radius_km: z.number().int().min(1).max(200),
  availability: z.enum(['available_now', 'available_from_date', 'busy']),
  available_from_date: z.string().optional(),
  preferred_work_types: z.array(z.enum(['daily_wage', 'contract', 'per_project', 'long_term'])).min(1),
  expected_wage_min: z.number().int().min(100).max(100_000),
  expected_wage_max: z.number().int().min(100).max(200_000),
  wage_unit: z.enum(['per_day', 'per_hour', 'per_project', 'per_month']),
  tools_owned: z.array(z.string().trim().min(1).max(60)).max(20),
  has_own_transport: z.boolean(),
  phone: z.string().optional(),
  show_phone_public: z.boolean(),
  show_exact_location: z.boolean(),
  bio: z.string().trim().max(600),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const worker = getOrCreateWorkerForSession(session);
  const completeness = computeProfileCompleteness({
    hasPhoto: Boolean(worker.avatar_url),
    hasBio: worker.bio.trim().length >= 15,
    skillsCount: worker.skills.length,
    hasLocation: Boolean(worker.city && worker.area && worker.pincode),
    hasWage: worker.expected_wage_min > 0,
    hasToolsOrTransport: worker.has_own_tools || worker.has_own_transport,
    portfolioCount: worker.portfolio_count,
    verificationLevel: worker.verification_level,
  });
  return NextResponse.json({ worker, completeness });
}

export async function PUT(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (session.role !== 'worker') {
    return NextResponse.json({ error: 'Only worker accounts can update worker profiles' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = ProfileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid profile fields' },
        { status: 400 }
      );
    }

    const updated = updateWorkerForSession(session, parsed.data);
    const completeness = computeProfileCompleteness({
      hasPhoto: Boolean(updated.avatar_url),
      hasBio: updated.bio.trim().length >= 15,
      skillsCount: updated.skills.length,
      hasLocation: Boolean(updated.city && updated.area && updated.pincode),
      hasWage: updated.expected_wage_min > 0,
      hasToolsOrTransport: updated.has_own_tools || updated.has_own_transport,
      portfolioCount: updated.portfolio_count,
      verificationLevel: updated.verification_level,
    });

    return NextResponse.json({ ok: true, worker: updated, completeness });
  } catch {
    return NextResponse.json({ error: 'Unable to update profile' }, { status: 500 });
  }
}
