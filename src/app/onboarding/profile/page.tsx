import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WorkerProfileEditor } from '@/components/kaamsetu/worker-profile-editor';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';

export default async function EditWorkerProfilePage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/auth');
  }
  if (session.role !== 'worker') {
    redirect('/onboarding');
  }

  const worker = getOrCreateWorkerForSession(session);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link href="/onboarding">
              <ArrowLeft className="h-4 w-4" />
              Back to Workspace
            </Link>
          </Button>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary sm:text-3xl">
            Edit Digital Worker Profile
          </h1>
        </div>
        <Button asChild variant="secondary">
          <Link href={`/worker/${worker.worker_id}`}>
            <QrCode className="h-4 w-4" />
            View Public Card
          </Link>
        </Button>
      </div>

      <WorkerProfileEditor initialWorker={worker} />
    </div>
  );
}
