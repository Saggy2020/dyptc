import { describe, expect, it } from 'vitest';
import { JOBS_SEED, WORKERS_SEED } from '@/data/seed';
import { rankWorkersForJob } from '@/lib/ai/matching-engine';
import {
  fallbackJobAssist,
  fallbackNlSearch,
  fallbackTeamBuilder,
  fallbackVoiceOnboard,
} from '@/lib/ai/fallbacks';

describe('KAAM-SETU Matching Engine & Resilient AI Fallbacks', () => {
  it('ranks trade-matched local workers highest with human-readable explanations', () => {
    const job1 = JOBS_SEED[0]; // Electrician in Kothrud, Pune
    const matches = rankWorkersForJob(job1, WORKERS_SEED);

    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].worker.occupation_slug).toBe('electrician');
    expect(matches[0].worker.city).toBe('Pune');
    expect(matches[0].matchPercentage).toBeGreaterThanOrEqual(80);
    expect(matches[0].explanation).toContain('match:');
  });

  it('parses Hindi/Hinglish natural-language search queries accurately', () => {
    const parsed = fallbackNlSearch('mujhe kal Pune mein ek electrician chahiye');
    expect(parsed.occupation_slug).toBe('electrician');
    expect(parsed.city).toBe('Pune');
    expect(parsed.availability).toBe('available_now');
    expect(parsed.explanation).toContain('Electrician');
  });

  it('extracts structured profile fields from regional voice transcript without mistaking city for name', () => {
    const noName = fallbackVoiceOnboard(
      'Main Pune Kothrud mein 8 saal se plumber hoon, 900 rupay roz',
      'hi'
    );
    expect(noName.full_name).toBe('');
    expect(noName.occupation_slug).toBe('plumber');
    expect(noName.years_experience).toBe(8);
    expect(noName.city).toBe('Pune');
    expect(noName.area).toBe('Kothrud');
    expect(noName.expected_wage_min).toBe(900);

    const withName = fallbackVoiceOnboard(
      'Mera naam Vikram Kale hai, main Baner Pune mein 6 saal se carpenter hoon',
      'mr'
    );
    expect(withName.full_name).toBe('Vikram Kale');
    expect(withName.occupation_slug).toBe('carpenter');
    expect(withName.area).toBe('Baner');
  });

  it('structures plain-language work needs into a job draft with fair wage ranges', () => {
    const draft = fallbackJobAssist(
      'Urgent bathroom tap leak and geyser install in Pune today',
      'Pune'
    );
    expect(draft.occupation_slug).toBe('plumber');
    expect(draft.city).toBe('Pune');
    expect(draft.urgency).toBe('urgent');
    expect(draft.budget_min_inr).toBeGreaterThanOrEqual(650);
  });

  it('builds a multi-trade contractor team for renovation briefs', () => {
    const team = fallbackTeamBuilder('2-BHK full renovation in Baner Pune', 'Pune');
    expect(team.city).toBe('Pune');
    expect(team.roles.length).toBeGreaterThanOrEqual(4);
    expect(team.roles.some((r) => r.occupation_slug === 'mason')).toBe(true);
    expect(team.roles.some((r) => r.occupation_slug === 'electrician')).toBe(true);
    expect(team.roles.some((r) => r.occupation_slug === 'painter')).toBe(true);
  });
});
