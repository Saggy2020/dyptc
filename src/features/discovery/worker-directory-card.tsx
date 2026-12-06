import Image from 'next/image';
import Link from 'next/link';
import { Briefcase, GitCompare, Heart, MapPin, Star, Truck, Wrench } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  AvailabilityChip,
  BharosaScoreBadge,
  VerificationBadge,
  WorkerIdBadge,
} from '@/components/kaamsetu/trust-badges';
import { TradeIcon } from '@/components/kaamsetu/trade-icon';
import { OCCUPATIONS_SEED } from '@/data/seed';
import { formatINR } from '@/lib/utils';
import type { WorkerWithDistance } from '@/lib/services/workers-service';
import type { AppLocale } from '@/i18n/config';

interface WorkerDirectoryCardProps {
  worker: WorkerWithDistance;
  locale: AppLocale;
  isSaved: boolean;
  isCompared: boolean;
  onToggleSave: (workerId: string) => void;
  onToggleCompare: (workerId: string) => void;
}

export function WorkerDirectoryCard({
  worker: w,
  locale,
  isSaved,
  isCompared,
  onToggleSave,
  onToggleCompare,
}: WorkerDirectoryCardProps) {
  const occName =
    locale === 'hi' ? w.occupation_hi : locale === 'mr' ? w.occupation_mr : w.occupation_en;
  const occ = OCCUPATIONS_SEED.find((o) => o.slug === w.occupation_slug);

  return (
    <Card
      className={`flex h-full flex-col justify-between transition-shadow hover:shadow-elevated ${
        isCompared ? 'ring-2 ring-primary' : ''
      }`}
    >
      <CardContent className="pt-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <Image
              src={w.avatar_url}
              alt={w.full_name}
              width={56}
              height={56}
              unoptimized
              className="h-14 w-14 rounded-2xl border object-cover"
            />
            <div>
              <h2 className="text-base font-bold text-secondary">{w.full_name}</h2>
              <p className="text-sm font-semibold text-saffron-700">{occName}</p>
              <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-saffron-500" aria-hidden="true" />
                <span>
                  {w.area}, {w.city}
                  {w.distanceKm !== null ? ` • ${w.distanceKm} km` : ''}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleSave(w.id)}
              aria-label={isSaved ? 'Remove from shortlist' : 'Save worker'}
              aria-pressed={isSaved}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border hover:bg-muted"
            >
              <Heart
                className={`h-4 w-4 ${isSaved ? 'fill-red-500 text-red-500' : 'text-muted-foreground'}`}
              />
            </button>
            <TradeIcon iconKey={occ?.icon_key ?? 'mason'} size="sm" />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <WorkerIdBadge workerId={w.worker_id} />
          <VerificationBadge level={w.verification_level} />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2">
          <BharosaScoreBadge score={w.bharosa_score} />
          <div className="flex items-center gap-1 text-sm font-bold text-secondary">
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
            <span>{w.rating_avg.toFixed(1)}</span>
            <span className="text-xs font-normal text-muted-foreground">({w.reviews_count})</span>
          </div>
          <AvailabilityChip status={w.availability} availableFromDate={w.available_from_date} />
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {w.skills.slice(0, 3).map((skill) => (
            <Badge key={skill} variant="outline" className="bg-background">
              {skill}
            </Badge>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              {w.years_experience} yrs
            </span>
            {w.has_own_tools && (
              <Wrench className="h-3.5 w-3.5 text-emerald-700" aria-label="Owns tools" />
            )}
            {w.has_own_transport && (
              <Truck className="h-3.5 w-3.5 text-navy-700" aria-label="Has own transport" />
            )}
          </div>
          <span className="text-sm font-extrabold text-secondary">
            {formatINR(w.expected_wage_min)}–{formatINR(w.expected_wage_max)}/d
          </span>
        </div>
      </CardContent>

      <div className="flex gap-2 px-5 pb-5 sm:px-6">
        <Button
          type="button"
          variant={isCompared ? 'default' : 'outline'}
          size="sm"
          onClick={() => onToggleCompare(w.id)}
          className="shrink-0"
        >
          <GitCompare className="h-4 w-4" />
          {isCompared ? 'Added' : 'Compare'}
        </Button>
        <Button asChild variant="secondary" size="sm" className="flex-1">
          <Link href={`/worker/${w.worker_id}`}>View Digital Card</Link>
        </Button>
      </div>
    </Card>
  );
}
