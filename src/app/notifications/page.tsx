import { redirect } from 'next/navigation';
import { NotificationsClient } from '@/components/kaamsetu/notifications-client';
import { getCurrentSession } from '@/lib/auth/session';
import { getDemoStore } from '@/lib/store/demo-store';

export default async function NotificationsPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/auth');
  }

  const store = getDemoStore();
  const list = store.notifications.filter((n) => n.user_id === session.id);

  return <NotificationsClient initialNotifications={list} />;
}
