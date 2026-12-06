import { SafetyClient } from '@/components/kaamsetu/safety-client';
import { getCurrentSession } from '@/lib/auth/session';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Fair Wages & Worker Safety Guidelines',
  description:
    'Check city-wise fair daily wage benchmarks, electrical/site safety checklists, and report non-payment or unsafe working conditions.',
};

export default async function SafetyPage() {
  const session = await getCurrentSession();
  return <SafetyClient isLoggedIn={Boolean(session)} />;
}
