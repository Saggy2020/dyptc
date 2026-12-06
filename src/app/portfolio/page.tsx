import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PortfolioManager } from '@/components/kaamsetu/portfolio-manager';
import { getCurrentSession } from '@/lib/auth/session';
import { getOrCreateWorkerForSession } from '@/lib/services/workers-service';
import { getDemoStore } from '@/lib/store/demo-store';

export default async function PortfolioPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/auth');
  }
  if (session.role !== 'worker') {
    redirect('/discover');
  }

  const worker = getOrCreateWorkerForSession(session);
  const store = getDemoStore();
  const projects = store.projects.filter((p) => p.worker_profile_id === worker.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link href="/onboarding">
              <ArrowLeft className="h-4 w-4" />
              Back to Workspace
            </Link>
          </Button>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary sm:text-3xl">
            My Work Portfolio & Showcase
          </h1>
          <p className="text-sm text-muted-foreground">
            Upload real site photos, pair Before/After views, and earn verification badges.
          </p>
        </div>

        <Button asChild variant="secondary">
          <Link href={`/worker/${worker.worker_id}`}>
            <QrCode className="h-4 w-4" />
            Preview Public Profile
          </Link>
        </Button>
      </div>

      <PortfolioManager
        initialProjects={projects}
        canEdit={true}
        defaultArea={`${worker.area}, ${worker.city}`}
      />
    </div>
  );
}
