import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { parseStrictBody } from '@/lib/security/api-guard';
import { enforceRateLimit } from '@/lib/security/sanitize';
import { validateAndSanitizeMediaUrl } from '@/lib/security/upload-validation';
import { postChatMessage } from '@/lib/services/jobs-service';
import { getDemoStore } from '@/lib/store/demo-store';
import { SendMessageStrictSchema } from '@/schemas/api-schemas';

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

  const rl = enforceRateLimit(`chat-msg:${session.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: rl.error }, { status: 429 });
  }

  const bodyRes = await parseStrictBody(req, SendMessageStrictSchema, 'Invalid message payload');
  if (!bodyRes.ok) {
    return bodyRes.response;
  }

  const payload = { ...bodyRes.data };
  if (payload.attachmentUrl && payload.attachmentType === 'image') {
    const imgCheck = validateAndSanitizeMediaUrl(payload.attachmentUrl, 'image', 3_000_000);
    if (!imgCheck.ok) {
      return NextResponse.json({ error: imgCheck.error }, { status: 400 });
    }
    payload.attachmentUrl = imgCheck.sanitizedUrl;
  }

  const res = postChatMessage(session, payload);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, message: res.message }, { status: 201 });
}
