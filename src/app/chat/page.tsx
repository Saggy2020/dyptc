import { redirect } from 'next/navigation';
import { ChatClient, type ChatThreadItem } from '@/components/kaamsetu/chat-client';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ applicationId?: string; directRequestId?: string }>;
}) {
  const [session, sp] = await Promise.all([getCurrentSession(), searchParams]);
  if (!session) {
    redirect('/auth');
  }

  const store = getDemoStore();
  const threads: ChatThreadItem[] = [];

  if (session.role === 'worker') {
    const worker = getOrCreateWorkerForSession(session);
    for (const app of store.applications.filter((a) => a.worker_profile_id === worker.id)) {
      const job = store.jobs.find((j) => j.id === app.job_id);
      if (!job) continue;
      const poster = store.customers.find((c) => c.user_id === job.poster_user_id);
      threads.push({
        key: `app:${app.id}`,
        applicationId: app.id,
        title: job.title,
        peerName: job.poster_name,
        peerPhone: poster?.phone,
        statusBadge: app.status.replace('_', ' '),
      });
    }
    for (const dr of store.directRequests.filter((d) => d.worker_profile_id === worker.id)) {
      const cust = store.customers.find((c) => c.user_id === dr.customer_user_id);
      threads.push({
        key: `dr:${dr.id}`,
        directRequestId: dr.id,
        title: `Direct Enquiry: ${dr.title}`,
        peerName: dr.customer_name,
        peerPhone: cust?.phone,
        statusBadge: dr.status,
      });
    }
  } else {
    const myJobs = store.jobs.filter((j) => j.poster_user_id === session.id);
    const myJobIds = new Set(myJobs.map((j) => j.id));
    for (const app of store.applications.filter((a) => myJobIds.has(a.job_id))) {
      const job = myJobs.find((j) => j.id === app.job_id);
      const w = store.workers.find((wk) => wk.id === app.worker_profile_id);
      threads.push({
        key: `app:${app.id}`,
        applicationId: app.id,
        title: job?.title ?? 'Job Application',
        peerName: app.worker_name,
        peerPhone: w?.phone,
        statusBadge: app.status.replace('_', ' '),
      });
    }
    for (const dr of store.directRequests.filter((d) => d.customer_user_id === session.id)) {
      const w = store.workers.find((wk) => wk.id === dr.worker_profile_id);
      threads.push({
        key: `dr:${dr.id}`,
        directRequestId: dr.id,
        title: `Direct Enquiry: ${dr.title}`,
        peerName: dr.worker_name,
        peerPhone: w?.phone,
        statusBadge: dr.status,
      });
    }
  }

  const initialThreadKey = sp.applicationId
    ? `app:${sp.applicationId}`
    : sp.directRequestId
    ? `dr:${sp.directRequestId}`
    : threads[0]?.key ?? null;

  const initialMessages = store.messages.filter((m) => {
    if (initialThreadKey?.startsWith('app:')) {
      return m.application_id === initialThreadKey.slice(4);
    }
    if (initialThreadKey?.startsWith('dr:')) {
      return m.direct_request_id === initialThreadKey.slice(3);
    }
    return false;
  });

  return (
    <ChatClient
      threads={threads}
      initialThreadKey={initialThreadKey}
      initialMessages={initialMessages}
      currentUserId={session.id}
    />
  );
}
