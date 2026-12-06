import { SafetyClient } from '@/components/kaamsetu/safety-client';
import { getCurrentSession } from '@/lib/auth/session';

export default async function SafetyPage() {
  const session = await getCurrentSession();
  return <SafetyClient isLoggedIn={Boolean(session)} />;
}
