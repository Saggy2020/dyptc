import { redirect } from 'next/navigation';
import { VoiceOnboardClient } from '@/components/kaamsetu/voice-onboard-client';
import { getCurrentSession } from '@/lib/auth/session';

export default async function VoiceOnboardingPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/auth?role=worker');
  }

  return (
    <VoiceOnboardClient
      defaultName={session.fullName}
      defaultCity={session.city ?? 'Pune'}
    />
  );
}
