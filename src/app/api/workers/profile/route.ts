import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit } from '@/lib/security/sanitize';
import { validateAndSanitizeMediaUrl } from '@/lib/security/upload-validation';
import {
  getOrCreateWorkerForSession,
  updateWorkerForSession,
} from '@/lib/services/workers-service';
import { computeProfileCompleteness } from '@/lib/utils';
import { ProfileUpdateSchema } from '@/schemas/api-schemas';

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

  const rl = enforceRateLimit(`profile-update:${session.id}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  try {
    const bodyRes = await parseStrictBody(req, ProfileUpdateSchema, 'Invalid profile fields');
    if (!bodyRes.ok) {
      return bodyRes.response;
    }

    const existingWorker = getOrCreateWorkerForSession(session);
    const profileData = { ...bodyRes.data };
    if (
      profileData.avatar_url &&
      profileData.avatar_url.trim().length > 0 &&
      profileData.avatar_url !== existingWorker.avatar_url
    ) {
      const avatarCheck = validateAndSanitizeMediaUrl(profileData.avatar_url, 'image', 1_500_000);
      if (!avatarCheck.ok) {
        return NextResponse.json({ error: avatarCheck.error }, { status: 400 });
      }
      profileData.avatar_url = avatarCheck.sanitizedUrl;
    }

    const updated = updateWorkerForSession(session, profileData);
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
