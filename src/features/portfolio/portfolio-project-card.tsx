import Image from 'next/image';
import { AlertTriangle, Eye, Film, ShieldCheck, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { BeforeAfterSlider } from '@/components/kaamsetu/before-after-slider';
import { formatINR } from '@/lib/utils';
import type { PortfolioProjectSeed } from '@/types/domain';

interface PortfolioProjectCardProps {
  project: PortfolioProjectSeed;
  canEdit: boolean;
  onInspect: (project: PortfolioProjectSeed) => void;
  onDelete: (projectId: string) => void;
}

export function PortfolioProjectCard({
  project,
  canEdit,
  onInspect,
  onDelete,
}: PortfolioProjectCardProps) {
  const beforeImg = project.media.find((m) => m.is_before_image);
  const afterImg = project.media.find((m) => m.is_after_image) ?? project.media[0];
  const flagged = project.media.some(
    (m) => m.authenticity_flag !== 'ok' && m.authenticity_flag !== 'reviewed_clear'
  );

  return (
    <Card className="overflow-hidden">
      <CardContent className="space-y-3 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge
            variant={
              project.verification_state === 'admin_verified'
                ? 'verified'
                : project.verification_state === 'customer_confirmed'
                ? 'secondary'
                : 'warning'
            }
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {project.verification_state.replace('_', ' ')}
          </Badge>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{project.location_area}</span>
            <span>•</span>
            <span>{project.duration_label}</span>
          </div>
        </div>

        {beforeImg && afterImg && afterImg.media_kind === 'image' ? (
          <BeforeAfterSlider
            beforeUrl={beforeImg.url}
            afterUrl={afterImg.url}
            altTitle={project.title}
            heightClass="h-52"
          />
        ) : afterImg?.media_kind === 'video' ? (
          <div className="relative overflow-hidden rounded-2xl border bg-black">
            <video src={afterImg.url} controls className="h-52 w-full object-contain">
              <track kind="captions" label="Project description" />
            </video>
            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-bold text-white">
              <Film className="h-3 w-3" aria-hidden="true" /> Video
            </span>
          </div>
        ) : (
          afterImg && (
            <div className="relative h-52 w-full overflow-hidden rounded-2xl border">
              <Image
                src={afterImg.url}
                alt={project.title}
                fill
                unoptimized
                className="object-cover"
              />
            </div>
          )
        )}

        <div>
          <h2 className="text-base font-extrabold text-secondary">{project.title}</h2>
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{project.description}</p>
        </div>

        {flagged && (
          <div className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Authenticity check flagged (duplicate hash or missing EXIF)
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <div className="text-xs font-semibold text-muted-foreground">
            {project.approx_value_inr
              ? `Est. ${formatINR(project.approx_value_inr)}`
              : project.category}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => onInspect(project)}>
              <Eye className="h-3.5 w-3.5" />
              Inspect
            </Button>
            {canEdit && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onDelete(project.id)}
                aria-label={`Delete ${project.title}`}
              >
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
