import { Suspense } from 'react';
import { AuthClient } from '@/components/kaamsetu/auth-client';
import { isDemoMode } from '@/lib/env';

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading auth...</div>}>
      <AuthClient demoMode={isDemoMode()} />
    </Suspense>
  );
}
