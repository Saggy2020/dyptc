/**
 * KAAM-SETU Supabase Seed Script
 * Usage:
 *   1. Ensure .env.local contains NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY
 *   2. Run SQL migrations in supabase/migrations/0001..0004
 *   3. Execute: npm run seed
 */
import { createClient } from '@supabase/supabase-js';
import {
  OCCUPATIONS_SEED,
  WORKERS_SEED,
  CUSTOMERS_AND_ADMIN_SEED,
  JOBS_SEED,
  PORTFOLIO_PROJECTS_SEED,
} from '../src/data/seed';

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    console.error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. ' +
        'Set them in .env.local to seed Supabase, or run the app directly in Demo Mode (NEXT_PUBLIC_DEMO_MODE=true).'
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log(`Seeding ${OCCUPATIONS_SEED.length} occupations...`);
  const occMap = new Map<string, string>();
  for (let i = 0; i < OCCUPATIONS_SEED.length; i++) {
    const o = OCCUPATIONS_SEED[i];
    if (!o) continue;
    const { data, error } = await supabase
      .from('occupations')
      .upsert(
        {
          slug: o.slug,
          name_en: o.name_en,
          name_hi: o.name_hi,
          name_mr: o.name_mr,
          icon_key: o.icon_key,
          category: o.category,
          min_daily_wage_inr: o.min_daily_wage_inr,
          recommended_daily_wage_inr: o.recommended_daily_wage_inr,
          safety_checklist: o.safety_checklist,
          display_order: i + 1,
        },
        { onConflict: 'slug' }
      )
      .select('id, slug')
      .single();

    if (error) throw new Error(`Occupation upsert failed (${o.slug}): ${error.message}`);
    occMap.set(data.slug, data.id);
  }

  console.log(`Seeding ${WORKERS_SEED.length} workers...`);
  const workerProfileIdMap = new Map<string, string>();
  for (const w of WORKERS_SEED) {
    const { data: userRow, error: userErr } = await supabase
      .from('users')
      .upsert(
        {
          role: 'worker',
          full_name: w.full_name,
          phone: w.phone,
          email: w.email,
          preferred_language: w.languages_spoken[0] ?? 'hi',
          avatar_url: w.avatar_url,
          is_phone_verified: true,
          dpdp_consent_at: new Date().toISOString(),
        },
        { onConflict: 'phone' }
      )
      .select('id')
      .single();

    if (userErr) throw new Error(`Worker user upsert failed (${w.worker_id}): ${userErr.message}`);

    const { data: wpRow, error: wpErr } = await supabase
      .from('worker_profiles')
      .upsert(
        {
          user_id: userRow.id,
          worker_id: w.worker_id,
          occupation_id: occMap.get(w.occupation_slug) ?? null,
          age: w.age ?? null,
          gender: w.gender ?? null,
          bio: w.bio,
          bio_hi: w.bio_hi,
          bio_mr: w.bio_mr,
          specialisations: w.specialisations,
          years_experience: w.years_experience,
          languages_spoken: w.languages_spoken,
          state_code: w.state_code,
          city: w.city,
          area: w.area,
          pincode: w.pincode,
          latitude: w.latitude,
          longitude: w.longitude,
          service_radius_km: w.service_radius_km,
          availability: w.availability,
          preferred_work_types: w.preferred_work_types,
          expected_wage_min: w.expected_wage_min,
          expected_wage_max: w.expected_wage_max,
          wage_unit: w.wage_unit,
          tools_owned: w.tools_owned,
          has_own_tools: w.has_own_tools,
          has_own_transport: w.has_own_transport,
          show_phone_public: w.show_phone_public,
          show_exact_location: w.show_exact_location,
          verification_level: w.verification_level,
          bharosa_score: w.bharosa_score,
          bharosa_breakdown: w.bharosa_breakdown,
          rating_avg: w.rating_avg,
          reviews_count: w.reviews_count,
          jobs_completed_count: w.jobs_completed_count,
          repeat_customers_count: w.repeat_customers_count,
          portfolio_count: w.portfolio_count,
          avg_response_minutes: w.avg_response_minutes,
          profile_completeness: w.profile_completeness,
          voice_onboarded: w.voice_onboarded,
        },
        { onConflict: 'worker_id' }
      )
      .select('id')
      .single();

    if (wpErr) throw new Error(`Worker profile upsert failed (${w.worker_id}): ${wpErr.message}`);
    workerProfileIdMap.set(w.id, wpRow.id);
  }

  console.log(`Seeding ${CUSTOMERS_AND_ADMIN_SEED.length} customers/contractors/admin...`);
  const customerUserIdMap = new Map<string, string>();
  for (const c of CUSTOMERS_AND_ADMIN_SEED) {
    const { data: userRow, error: uErr } = await supabase
      .from('users')
      .upsert(
        {
          role: c.role,
          full_name: c.full_name,
          phone: c.phone,
          email: c.email,
          preferred_language: 'en',
          is_phone_verified: true,
          dpdp_consent_at: new Date().toISOString(),
        },
        { onConflict: 'phone' }
      )
      .select('id')
      .single();

    if (uErr) throw new Error(`Customer user upsert failed (${c.email}): ${uErr.message}`);
    customerUserIdMap.set(c.user_id, userRow.id);

    if (c.role !== 'admin') {
      await supabase.from('customer_profiles').upsert(
        {
          user_id: userRow.id,
          is_business: c.is_business,
          company_name: c.company_name ?? null,
          city: c.city,
          area: c.area,
          pincode: c.pincode,
          verified_payer_badge: c.verified_payer_badge,
        },
        { onConflict: 'user_id' }
      );
    }
  }

  console.log(`Seeding ${PORTFOLIO_PROJECTS_SEED.length} showcase portfolio projects...`);
  for (const p of PORTFOLIO_PROJECTS_SEED) {
    const dbWorkerId = workerProfileIdMap.get(p.worker_profile_id);
    if (!dbWorkerId) continue;

    const { data: projRow, error: pErr } = await supabase
      .from('portfolio_projects')
      .insert({
        worker_profile_id: dbWorkerId,
        title: p.title,
        title_hi: p.title_hi,
        title_mr: p.title_mr,
        category: p.category,
        description: p.description,
        project_date: p.project_date,
        location_area: p.location_area,
        duration_label: p.duration_label,
        approx_value_inr: p.approx_value_inr,
        materials_tools_used: p.materials_tools_used,
        client_or_contractor_name: p.client_or_contractor_name ?? null,
        verification_state: p.verification_state,
        ai_assisted: p.ai_assisted,
        ai_quality_tag: p.ai_quality_tag ?? null,
        has_before_after: p.has_before_after,
      })
      .select('id')
      .single();

    if (!pErr && projRow) {
      for (const m of p.media) {
        await supabase.from('portfolio_media').insert({
          project_id: projRow.id,
          media_kind: m.media_kind,
          url: m.url,
          is_before_image: m.is_before_image,
          is_after_image: m.is_after_image,
          caption: m.caption,
          authenticity_flag: m.authenticity_flag,
        });
      }
    }
  }

  console.log(`Seeding ${JOBS_SEED.length} jobs...`);
  for (const j of JOBS_SEED) {
    const posterId = customerUserIdMap.get(j.poster_user_id);
    if (!posterId) continue;

    await supabase.from('jobs').insert({
      poster_user_id: posterId,
      occupation_id: occMap.get(j.occupation_slug) ?? null,
      title: j.title,
      category: j.category,
      description: j.description,
      workers_needed: j.workers_needed,
      workers_hired: j.workers_hired,
      city: j.city,
      area: j.area,
      pincode: j.pincode,
      latitude: j.latitude,
      longitude: j.longitude,
      budget_type: j.budget_type,
      budget_min_inr: j.budget_min_inr,
      budget_max_inr: j.budget_max_inr,
      duration_label: j.duration_label,
      start_date: j.start_date,
      urgency: j.urgency,
      preferred_language: j.preferred_language,
      status: j.status,
      applications_count: j.applications_count,
    });
  }

  console.log('KAAM-SETU Supabase seed complete!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
