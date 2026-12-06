import { getLocale } from 'next-intl/server';
import { SettingsClient } from '@/components/kaamsetu/settings-client';
import type { AppLocale } from '@/i18n/config';
import { getCurrentSession } from '@/lib/auth/session';

export default async function SettingsPage() {
  const [locale, session] = await Promise.all([getLocale(), getCurrentSession()]);

  return (
    <SettingsClient
      locale={locale as AppLocale}
      isLoggedIn={Boolean(session)}
      userName={session?.fullName}
    />
  );
}
