import { CheckCircle2, ShieldAlert, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { AvailabilityStatus, VerificationLevel } from '@/types/domain';

export function VerificationBadge({ level }: { level: VerificationLevel }) {
  if (level === 'level_3') {
    return (
      <Badge variant="verified" className="gap-1 px-2.5 py-1">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>L3 Work & ID Verified</span>
      </Badge>
    );
  }
  if (level === 'level_2') {
    return (
      <Badge variant="secondary" className="gap-1 px-2.5 py-1">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        <span>L2 ID Verified</span>
      </Badge>
    );
  }
  if (level === 'level_1') {
    return (
      <Badge variant="outline" className="gap-1 px-2.5 py-1">
        <Smartphone className="h-3.5 w-3.5 text-saffron-600" />
        <span>L1 Phone Verified</span>
      </Badge>
    );
  }
  return (
    <Badge variant="warning" className="gap-1 px-2.5 py-1">
      <ShieldAlert className="h-3.5 w-3.5" />
      <span>Unverified</span>
    </Badge>
  );
}

export function WorkerIdBadge({ workerId }: { workerId: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-navy-100 bg-navy-50 px-2.5 py-1 font-mono text-xs font-bold tracking-wide text-navy-800 dark:border-navy-700 dark:bg-navy-900 dark:text-navy-100">
      <Sparkles className="h-3 w-3 text-saffron-500" />
      {workerId}
    </span>
  );
}

export function BharosaScoreBadge({ score, className }: { score: number; className?: string }) {
  const tierColor =
    score >= 85
      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
      : score >= 70
      ? 'border-saffron-200 bg-saffron-50 text-saffron-700'
      : 'border-amber-200 bg-amber-50 text-amber-900';

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold',
        tierColor,
        className
      )}
      title="Bharosa Score (0-100)"
    >
      <span className="text-[11px] uppercase tracking-wider opacity-95">Bharosa</span>
      <span className="text-sm font-extrabold">{score}</span>
      <span className="opacity-95">/100</span>
    </div>
  );
}

export function AvailabilityChip({
  status,
  availableFromDate,
  labels,
}: {
  status: AvailabilityStatus;
  availableFromDate?: string;
  labels?: { now: string; soon: string; busy: string };
}) {
  const baseText =
    status === 'available_now'
      ? (labels?.now ?? 'Available Now')
      : status === 'available_from_date'
      ? (labels?.soon ?? 'Available Soon')
      : (labels?.busy ?? 'Busy');
  const text =
    status === 'available_from_date' && availableFromDate
      ? `${baseText} (${availableFromDate})`
      : baseText;

  const dotClass =
    status === 'available_now'
      ? 'bg-emerald-600'
      : status === 'available_from_date'
      ? 'bg-amber-500'
      : 'bg-slate-400';

  const pillClass =
    status === 'available_now'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
      : status === 'available_from_date'
      ? 'border-amber-200 bg-amber-50 text-amber-900'
      : 'border-slate-200 bg-slate-100 text-slate-700';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold',
        pillClass
      )}
    >
      <span className={cn('h-2 w-2 rounded-full', dotClass)} />
      {text}
    </span>
  );
}
