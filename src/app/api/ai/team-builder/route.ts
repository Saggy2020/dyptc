import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { OCCUPATIONS_SEED } from '@/data/seed';
import { fallbackTeamBuilder } from '@/lib/ai/fallbacks';
import { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
import { AI_PROMPTS } from '@/lib/ai/prompts';
import { getDemoStore } from '@/lib/store/demo-store';

const TeamInputSchema = z.object({
  projectDescription: z.string().trim().min(6).max(900),
  cityHint: z.string().max(60).default('Pune'),
});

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
  try {
    const body = await req.json();
    const parsed = TeamInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Describe your project scope.' }, { status: 400 });
    }

    const aiRes = await generateStructuredWithFallback({
      prompt: AI_PROMPTS.teamBuilder(parsed.data.projectDescription, parsed.data.cityHint),
      schema: TeamOutputSchema,
      fallback: () => fallbackTeamBuilder(parsed.data.projectDescription, parsed.data.cityHint),
    });

    const store = getDemoStore();
    const teamWithMatches = aiRes.data.roles.map((role) => {
      const occ =
        OCCUPATIONS_SEED.find((o) => o.slug === role.occupation_slug) ?? OCCUPATIONS_SEED[0];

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
        .slice(0, Math.max(3, role.headcount + 1));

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
