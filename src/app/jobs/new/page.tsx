import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PostJobForm } from '@/components/kaamsetu/post-job-form';
import { getCurrentSession } from '@/lib/auth/session';

export default async function NewJobPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/auth?role=customer');
  }
  if (session.role === 'worker') {
    redirect('/jobs');
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/jobs">
          <ArrowLeft className="h-4 w-4" />
          Back to Job Feed
        </Link>
      </Button>
      <PostJobForm defaultCity={session.city || 'Pune'} />
    </div>
  );
}
