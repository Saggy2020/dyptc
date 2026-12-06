import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { getDemoStore } from '@/lib/store/demo-store';
import { MarkNotificationsReadStrictSchema } from '@/schemas/api-schemas';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  const store = getDemoStore();
  const list = store.notifications.filter((n) => n.user_id === session.id);
  const unreadCount = list.filter((n) => !n.is_read).length;

  return NextResponse.json({ notifications: list, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const bodyRes = await parseStrictBody(
    req,
    MarkNotificationsReadStrictSchema,
    'Invalid request'
  );
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const store = getDemoStore();
  for (const n of store.notifications) {
    if (n.user_id !== session.id) continue;
    if (bodyRes.data.markAll || n.id === bodyRes.data.id) {
      n.is_read = true;
    }
  }

  const list = store.notifications.filter((n) => n.user_id === session.id);
  return NextResponse.json({
    ok: true,
    notifications: list,
    unreadCount: list.filter((n) => !n.is_read).length,
  });
}
