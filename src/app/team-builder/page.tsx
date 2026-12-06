import { TeamBuilderClient } from '@/components/kaamsetu/team-builder-client';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI Multi-Trade Crew Builder',
  description:
    'Plan renovation and civil site crews across trades with transparent daily-wage budgets and matched verified KAAM-SETU workers.',
};

export default function TeamBuilderPage() {
  return <TeamBuilderClient />;
}
