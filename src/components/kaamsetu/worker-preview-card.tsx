import Image from 'next/image';
import Link from 'next/link';
import { Briefcase, MapPin, Star, Wrench, Truck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { OCCUPATIONS_SEED } from '@/data/seed';
import { formatINR } from '@/lib/utils';
import {
  AvailabilityChip,
  BharosaScoreBadge,
  VerificationBadge,
  WorkerIdBadge,
} from './trust-badges';
import { TradeIcon } from './trade-icon';
import type { AppLocale } from '@/i18n/config';
import type { WorkerSeed } from '@/types/domain';

interface WorkerPreviewCardProps {
  worker: WorkerSeed;
  locale: AppLocale;
  labels: {
    perDay: string;
    yearsExp: string;
    ownTools: string;
    ownTransport: string;
    viewProfile: string;
    now: string;
    soon: string;
    busy: string;
  };
}

export function WorkerPreviewCard({ worker, locale, labels }: WorkerPreviewCardProps) {
  const occName =
    locale === 'hi'
      ? worker.occupation_hi
      : locale === 'mr'
      ? worker.occupation_mr
      : worker.occupation_en;

  const occ = OCCUPATIONS_SEED.find((o) => o.slug === worker.occupation_slug);

  return (
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-elevated">
      <CardContent className="pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Image
              src={worker.avatar_url}
              alt={worker.full_name}
              width={56}
              height={56}
              unoptimized
              className="h-14 w-14 rounded-2xl border object-cover shadow-sm"
            />
            <div>
              <h3 className="text-base font-bold text-secondary">{worker.full_name}</h3>
              <p className="text-sm font-semibold text-saffron-700">{occName}</p>
              <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-saffron-500" />
                <span>
                  {worker.area}, {worker.city}
                </span>
              </div>
            </div>
          </div>
          <TradeIcon iconKey={occ?.icon_key ?? 'mason'} size="sm" />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <WorkerIdBadge workerId={worker.worker_id} />
          <VerificationBadge level={worker.verification_level} />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2">
          <BharosaScoreBadge score={worker.bharosa_score} />
          <div className="flex items-center gap-1 text-sm font-bold text-secondary">
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
            <span>{worker.rating_avg.toFixed(1)}</span>
            <span className="text-xs font-normal text-muted-foreground">
              ({worker.reviews_count})
            </span>
          </div>
          <AvailabilityChip
            status={worker.availability}
            availableFromDate={worker.available_from_date}
            labels={{ now: labels.now, soon: labels.soon, busy: labels.busy }}
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {worker.skills.slice(0, 3).map((skill) => (
            <Badge key={skill} variant="outline" className="bg-background font-medium">
              {skill}
            </Badge>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
              <Briefcase className="h-3.5 w-3.5 text-navy-600" />
              {worker.years_experience} {labels.yearsExp}
            </span>
            {worker.has_own_tools && (
              <span className="inline-flex items-center gap-1" title={labels.ownTools}>
                <Wrench className="h-3.5 w-3.5 text-emerald-700" />
                {labels.ownTools}
              </span>
            )}
            {worker.has_own_transport && (
              <span className="inline-flex items-center gap-1" title={labels.ownTransport}>
                <Truck className="h-3.5 w-3.5 text-navy-700" />
              </span>
            )}
          </div>
          <span className="text-sm font-extrabold text-secondary">
            {formatINR(worker.expected_wage_min)}–{formatINR(worker.expected_wage_max)}
            <span className="text-xs font-medium text-muted-foreground">{labels.perDay}</span>
          </span>
        </div>
      </CardContent>

      <div className="px-5 pb-5 sm:px-6">
        <Button asChild variant="secondary" className="w-full">
          <Link href={`/worker/${worker.worker_id}`}>{labels.viewProfile}</Link>
        </Button>
      </div>
    </Card>
  );
}
