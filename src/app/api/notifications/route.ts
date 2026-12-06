import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { getDemoStore } from '@/lib/store/demo-store';

const MarkReadSchema = z.object({
  id: z.string().optional(),
  markAll: z.boolean().optional(),
});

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

  const body = await req.json();
  const parsed = MarkReadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const store = getDemoStore();
  for (const n of store.notifications) {
    if (n.user_id !== session.id) continue;
    if (parsed.data.markAll || n.id === parsed.data.id) {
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
