import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { OCCUPATIONS_SEED } from '@/data/seed';
import { fallbackTeamBuilder } from '@/lib/ai/fallbacks';
import { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
import { AI_PROMPTS } from '@/lib/ai/prompts';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit, getRequestIp } from '@/lib/security/sanitize';
import { canViewWorkerPhone } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { TeamBuilderStrictSchema } from '@/schemas/api-schemas';

const TeamOutputSchema = z.object({
  project_summary: z.string(),
  city: z.string(),
  roles: z.array(
    z.object({
      occupation_slug: z.string(),
      headcount: z.number().int().min(1).max(50),
      estimated_days: z.number().int().min(1).max(180),
      daily_budget_inr: z.number().int().min(400).max(5000),
      rationale: z.string(),
    })
  ),
});

export async function POST(req: NextRequest) {
  const rl = enforceRateLimit(`ai-team:${getRequestIp(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  try {
    const bodyRes = await parseStrictBody(
      req,
      TeamBuilderStrictSchema,
      'Describe your project scope.'
    );
    if (!bodyRes.ok) {
      return bodyRes.response;
    }

    const aiRes = await generateStructuredWithFallback({
      prompt: AI_PROMPTS.teamBuilder(
        bodyRes.data.projectDescription,
        bodyRes.data.cityHint
      ),
      schema: TeamOutputSchema,
      fallback: () =>
        fallbackTeamBuilder(bodyRes.data.projectDescription, bodyRes.data.cityHint),
    });

    const session = await getCurrentSession();
    const fallbackOcc = OCCUPATIONS_SEED[0]!;
    const store = getDemoStore();
    const teamWithMatches = aiRes.data.roles.map((role) => {
      const occ = OCCUPATIONS_SEED.find((o) => o.slug === role.occupation_slug) ?? fallbackOcc;

      // Match workers in target city first, else across platform sorted by Bharosa Score
      const cityMatches = store.workers.filter(
        (w) =>
          !store.suspendedUserIds.includes(w.user_id) &&
          w.occupation_slug === occ.slug &&
          w.city.toLowerCase() === aiRes.data.city.toLowerCase()
      );
      const fallbackMatches = store.workers.filter(
        (w) => !store.suspendedUserIds.includes(w.user_id) && w.occupation_slug === occ.slug
      );

      const candidates = (cityMatches.length >= role.headcount ? cityMatches : fallbackMatches)
        .sort((a, b) => b.bharosa_score - a.bharosa_score)
        .slice(0, Math.max(3, role.headcount + 1))
        .map((w) => ({
          ...w,
          email: undefined,
          phone: canViewWorkerPhone(w, session) ? w.phone : undefined,
        }));

      return {
        ...role,
        occupation_name: occ.name_en,
        icon_key: occ.icon_key,
        estimated_role_cost_inr: role.headcount * role.estimated_days * role.daily_budget_inr,
        matched_workers: candidates,
      };
    });

    const totalEstimatedLaborInr = teamWithMatches.reduce(
      (sum, r) => sum + r.estimated_role_cost_inr,
      0
    );

    return NextResponse.json({
      ok: true,
      aiSuggested: true,
      provider: aiRes.provider,
      project_summary: aiRes.data.project_summary,
      city: aiRes.data.city,
      total_estimated_labor_inr: totalEstimatedLaborInr,
      roles: teamWithMatches,
    });
  } catch {
    return NextResponse.json({ error: 'Team builder failed' }, { status: 500 });
  }
}
