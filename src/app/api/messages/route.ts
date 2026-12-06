import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth/session';
import { postChatMessage } from '@/lib/services/jobs-service';
import { getDemoStore } from '@/lib/store/demo-store';

const SendMessageSchema = z
  .object({
    applicationId: z.string().optional(),
    directRequestId: z.string().optional(),
    body: z.string().trim().max(1500).optional(),
    attachmentUrl: z.string().max(3_500_000).optional(),
    attachmentType: z.enum(['image', 'voice_note']).optional(),
  })
  .refine((d) => Boolean(d.body || d.attachmentUrl), {
    message: 'Message text or attachment is required.',
  });

export async function GET(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const applicationId = req.nextUrl.searchParams.get('applicationId');
  const directRequestId = req.nextUrl.searchParams.get('directRequestId');
  const store = getDemoStore();

  const messages = store.messages.filter((m) => {
    if (applicationId && m.application_id !== applicationId) return false;
    if (directRequestId && m.direct_request_id !== directRequestId) return false;
    return m.sender_user_id === session.id || m.recipient_user_id === session.id;
  });

  // Mark recipient messages as read
  for (const m of messages) {
    if (m.recipient_user_id === session.id) {
      m.is_read = true;
    }
  }

  return NextResponse.json({ messages });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await req.json();
  const parsed = SendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid message payload' },
      { status: 400 }
    );
  }

  const res = postChatMessage(session, parsed.data);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, message: res.message }, { status: 201 });
}
