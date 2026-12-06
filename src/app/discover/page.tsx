import { getLocale } from 'next-intl/server';
import { DiscoverClient } from '@/components/kaamsetu/discover-client';
import type { AppLocale } from '@/i18n/config';
import { getCurrentSession } from '@/lib/auth/session';
import { searchWorkers } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

export default async function DiscoverPage() {
  const [locale, session] = await Promise.all([getLocale(), getCurrentSession()]);
  const workers = searchWorkers({ sort: 'best_match' });
  const store = getDemoStore();
  const savedIds = session ? store.savedWorkers[session.id] ?? [] : [];

  return (
    <DiscoverClient
      initialWorkers={workers}
      initialSavedIds={savedIds}
      isLoggedIn={Boolean(session)}
      locale={locale as AppLocale}
    />
  );
}
