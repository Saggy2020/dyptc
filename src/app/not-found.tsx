import Link from 'next/link';
import { SearchX } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default async function NotFound() {
  const t = await getTranslations();

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center px-4 py-12">
      <Card className="w-full text-center">
        <CardContent className="pt-8 pb-8">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-50 text-navy-800">
            <SearchX className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-secondary">{t('errors.notFoundTitle')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t('errors.notFoundDesc')}</p>
          <Button asChild className="mt-6">
            <Link href="/">{t('common.backHome')}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
