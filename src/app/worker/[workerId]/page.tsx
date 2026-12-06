import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Phone,
  Star,
  Truck,
  Wrench,
} from 'lucide-react';
import { getLocale } from 'next-intl/server';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  AvailabilityChip,
  BharosaScoreBadge,
  VerificationBadge,
  WorkerIdBadge,
} from '@/components/kaamsetu/trust-badges';
import { PortfolioManager } from '@/components/kaamsetu/portfolio-manager';
import { WorkerQrCard } from '@/components/kaamsetu/worker-qr-card';
import { RecentlyViewedTracker } from '@/components/kaamsetu/recently-viewed-tracker';
import { DirectHireModal } from '@/components/kaamsetu/direct-hire-modal';
import { ReportModal } from '@/components/kaamsetu/report-modal';
import { EndorsementsPanel } from '@/components/kaamsetu/endorsements-panel';
import { getDemoStore } from '@/lib/store/demo-store';
import { getCurrentSession } from '@/lib/auth/session';
import { canViewWorkerPhone, getWorkerDetails } from '@/lib/services/workers-service';
import { formatINR, maskPhoneNumber } from '@/lib/utils';
import type { Metadata } from 'next';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ workerId: string }>;
}): Promise<Metadata> {
  const { workerId } = await params;
  const details = getWorkerDetails(workerId);
  if (!details) return { title: 'Worker Not Found' };
  const { worker } = details;
  return {
    title: `${worker.full_name} (${worker.occupation_en}) — ${worker.worker_id}`,
    description: `${worker.full_name} is a ${worker.years_experience}-year experienced ${worker.occupation_en} in ${worker.area}, ${worker.city}. Bharosa Score ${worker.bharosa_score}/100.`,
  };
}

export default async function PublicWorkerProfilePage({
  params,
}: {
  params: Promise<{ workerId: string }>;
}) {
  const [{ workerId }, locale, session] = await Promise.all([
    params,
    getLocale(),
    getCurrentSession(),
  ]);

  const details = getWorkerDetails(workerId);
  if (!details) {
    notFound();
  }

  const { worker, projects, reviews, liveStatus, qrScansCount } = details;
  const store = getDemoStore();
  const workerEndorsements = store.endorsements.filter((e) => e.to_worker_id === worker.id);
  const canSeePhone = canViewWorkerPhone(worker, session);
  const isOwner = Boolean(session && session.workerId === worker.worker_id);

  const occName =
    locale === 'hi'
      ? worker.occupation_hi
      : locale === 'mr'
      ? worker.occupation_mr
      : worker.occupation_en;
  const bioText =
    locale === 'hi' ? worker.bio_hi : locale === 'mr' ? worker.bio_mr : worker.bio;

  const breakdownItems = [
    { label: 'ID & Work Verification', val: worker.bharosa_breakdown.verification_pts, max: 25 },
    { label: 'Confirmed Jobs Completed', val: worker.bharosa_breakdown.jobs_pts, max: 20 },
    { label: 'Customer Ratings', val: worker.bharosa_breakdown.rating_pts, max: 20 },
    { label: 'Repeat Customers', val: worker.bharosa_breakdown.repeat_customers_pts, max: 10 },
    { label: 'Verified Portfolio Evidence', val: worker.bharosa_breakdown.portfolio_pts, max: 10 },
    { label: 'Response Speed', val: worker.bharosa_breakdown.response_pts, max: 10 },
    { label: 'Profile Completeness', val: worker.bharosa_breakdown.completeness_pts, max: 5 },
  ];

  const cleanDigits = worker.phone.replace(/\D/g, '').slice(-10);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <RecentlyViewedTracker workerId={worker.worker_id} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link href="/discover">
            <ArrowLeft className="h-4 w-4" />
            Discover All Workers
          </Link>
        </Button>

        {isOwner && (
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/onboarding/profile">Edit Profile</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/portfolio">Manage Portfolio</Link>
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Main Profile & Portfolio */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="overflow-hidden border-2 border-navy-100">
            <div className="bg-secondary px-6 py-6 text-secondary-foreground">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <Image
                    src={worker.avatar_url}
                    alt={worker.full_name}
                    width={84}
                    height={84}
                    unoptimized
                    className="h-20 w-20 rounded-2xl border-2 border-saffron-500 object-cover shadow-md"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-extrabold">{worker.full_name}</h1>
                      <Badge
                        variant={liveStatus === 'valid' ? 'verified' : 'warning'}
                        className="border-0"
                      >
                        {liveStatus === 'valid' ? 'Active Valid ID' : liveStatus}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-saffron-200">{occName}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-navy-100">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {worker.area}, {worker.city} ({worker.pincode}) •{' '}
                        {worker.service_radius_km} km radius
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <WorkerIdBadge workerId={worker.worker_id} />
                  <VerificationBadge level={worker.verification_level} />
                </div>
              </div>
            </div>

            <CardContent className="space-y-5 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/60 p-4">
                <BharosaScoreBadge score={worker.bharosa_score} />
                <div className="flex items-center gap-1.5 font-bold text-secondary">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
                  <span>{worker.rating_avg.toFixed(1)}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    ({worker.reviews_count} reviews • {worker.jobs_completed_count} jobs)
                  </span>
                </div>
                <AvailabilityChip
                  status={worker.availability}
                  availableFromDate={worker.available_from_date}
                />
                <div className="text-base font-extrabold text-secondary">
                  {formatINR(worker.expected_wage_min)}–{formatINR(worker.expected_wage_max)} / day
                </div>
              </div>

              <p className="text-sm leading-relaxed text-foreground">{bioText}</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Skills & Specialisations
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[...worker.skills, ...worker.specialisations].map((s) => (
                      <Badge key={s} variant="secondary">
                        {s}
                      </Badge>
                    ))}
                  </div>
                  {worker.badges.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {worker.badges.map((b) => (
                        <Badge key={b} variant="saffron">
                          <Award className="h-3 w-3" />
                          {b}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5 text-sm">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Tools, Transport & Contact
                  </h2>
                  <div className="flex items-start gap-2">
                    <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <span>
                      {worker.tools_owned.length
                        ? worker.tools_owned.join(', ')
                        : 'Standard trade tool kit'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-navy-700" />
                    <span>
                      {worker.has_own_transport ? 'Own Two-Wheeler / Transport' : 'Local Transit'}
                    </span>
                  </div>
                  <div className="rounded-xl border bg-muted/40 p-3">
                    <div className="flex items-center gap-2 font-semibold">
                      <Phone className="h-4 w-4 text-primary" />
                      {canSeePhone ? (
                        <span>{worker.phone}</span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {maskPhoneNumber(worker.phone)}{' '}
                          {session ? (
                            <span>(Protected — send Direct Hire Enquiry to connect)</span>
                          ) : (
                            <>
                              (
                              <Link href="/auth" className="font-bold text-primary underline">
                                Sign in to unlock contact
                              </Link>
                              )
                            </>
                          )}
                        </span>
                      )}
                    </div>
                    {canSeePhone && (
                      <div className="mt-2 flex gap-2">
                        <Button asChild size="sm" variant="default" className="flex-1">
                          <a href={`tel:${worker.phone}`}>
                            <Phone className="h-3.5 w-3.5" />
                            Call Now
                          </a>
                        </Button>
                        <Button asChild size="sm" variant="success" className="flex-1">
                          <a
                            href={`https://wa.me/91${cleanDigits}?text=${encodeURIComponent(
                              `Namaste ${worker.full_name}, I saw your KAAM-SETU profile (${worker.worker_id}). Are you available for work?`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Portfolio Showcase with Before/After Slider */}
          <Card>
            <CardHeader>
              <CardTitle className="text-secondary">
                Work Portfolio Showcase ({projects.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {projects.length > 0 ? (
                <PortfolioManager
                  initialProjects={projects}
                  canEdit={isOwner}
                  defaultArea={`${worker.area}, ${worker.city}`}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  No project photos uploaded yet. Verified work photos increase customer trust by
                  3x.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Verified Reviews */}
          {reviews.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-secondary">Customer Feedback & Reviews</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {reviews.map((rev) => (
                  <div key={rev.id} className="rounded-2xl border bg-muted/30 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-secondary">
                        {rev.reviewer_name} • {rev.reviewer_city}
                      </div>
                      <Badge variant="verified">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {rev.overall_rating.toFixed(1)} ★ Confirmed Hire
                      </Badge>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-muted-foreground">
                      Job: {rev.job_title}
                    </div>
                    <p className="mt-2 text-sm text-foreground">{rev.comment}</p>
                    {rev.worker_reply && (
                      <div className="mt-2 rounded-xl border bg-card px-3 py-2 text-xs">
                        <strong className="text-secondary">Worker Reply:</strong> {rev.worker_reply}
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Peer Community Endorsements */}
          <EndorsementsPanel
            workerProfileId={worker.id}
            workerName={worker.full_name}
            workerIdCode={worker.worker_id}
            initialEndorsements={workerEndorsements}
            canEndorseAsPeer={Boolean(session?.role === 'worker' && !isOwner)}
          />
        </div>

        {/* Right Sidebar: Direct Hire + QR Card + Bharosa Breakdown */}
        <div className="space-y-6 lg:col-span-4">
          <DirectHireModal
            workerProfileId={worker.id}
            workerName={worker.full_name}
            defaultCity={worker.city}
            defaultArea={worker.area}
            isLoggedIn={Boolean(session)}
            userRole={session?.role ?? null}
          />
          <WorkerQrCard worker={worker} occupationLabel={occName} />
          <Button asChild variant="outline" className="w-full">
            <Link href={`/work-history?workerId=${worker.worker_id}`}>
              View Work History & Certificate PDF
            </Link>
          </Button>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-secondary">
                Bharosa Score Breakdown ({worker.bharosa_score}/100)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {breakdownItems.map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{item.label}</span>
                    <span className="text-secondary">
                      {item.val}/{item.max}
                    </span>
                  </div>
                  <Progress value={Math.round((item.val / item.max) * 100)} className="h-2" />
                </div>
              ))}
              <div className="border-t pt-2 text-[11px] text-muted-foreground">
                Total QR & profile verifications logged: <strong>{qrScansCount}</strong>
              </div>
              <div className="border-t pt-2">
                <ReportModal
                  targetLabel={`${worker.full_name} (${worker.worker_id})`}
                  reportedUserId={worker.user_id}
                  reportedWorkerIdCode={worker.worker_id}
                  isLoggedIn={Boolean(session)}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
