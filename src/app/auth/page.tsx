import { AuthClient } from '@/components/kaamsetu/auth-client';
import { isDemoMode } from '@/lib/env';

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const sp = await searchParams;
  return <AuthClient demoMode={isDemoMode()} initialRole={sp.role} />;
}
