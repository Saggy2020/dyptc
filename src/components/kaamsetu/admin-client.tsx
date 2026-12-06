'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertOctagon,
  CheckCircle2,
  ClipboardList,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type {
  AuditLogSeed,
  ModerationReportSeed,
  PortfolioProjectSeed,
  VerificationSubmissionSeed,
} from '@/types/domain';

interface AdminClientProps {
  metrics: {
    totalWorkers: number;
    totalCustomers: number;
    totalJobs: number;
    pendingVerifications: number;
    openReports: number;
    suspendedUsers: number;
  };
  initialVerifications: VerificationSubmissionSeed[];
  initialPendingProjects: PortfolioProjectSeed[];
  initialReports: ModerationReportSeed[];
  initialAuditLogs: AuditLogSeed[];
}

export function AdminClient({
  metrics,
  initialVerifications,
  initialPendingProjects,
  initialReports,
  initialAuditLogs,
}: AdminClientProps) {
  const router = useRouter();
  const [verifications, setVerifications] = useState(initialVerifications);
  const [projects, setProjects] = useState(initialPendingProjects);
  const [reports, setReports] = useState(initialReports);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [modNotes, setModNotes] = useState<Record<string, string>>({});

  async function decideVerification(id: string, decision: 'approved' | 'rejected') {
    const reason =
      reasons[id]?.trim() ||
      (decision === 'approved'
        ? 'Verified against submitted ID reference and profile consistency.'
        : 'Submitted ID details did not match profile.');

    const res = await fetch(`/api/admin/verifications/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, reason }),
    });
    if (res.ok) {
      const data = await res.json();
      setVerifications((prev) => prev.map((v) => (v.id === id ? data.submission : v)));
      router.refresh();
    }
  }

  async function verifyPortfolioProject(projectId: string) {
    const res = await fetch(`/api/admin/portfolio/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: 'admin_verified' }),
    });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      router.refresh();
    }
  }

  async function moderateReport(
    reportId: string,
    status: 'resolved' | 'dismissed',
    suspendUser: boolean
  ) {
    const resolutionNote =
      modNotes[reportId]?.trim() ||
      (suspendUser
        ? 'Confirmed violation; account suspended and QR status flagged.'
        : 'Reviewed and closed by Trust & Moderation team.');

    const res = await fetch(`/api/admin/reports/${reportId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, resolutionNote, suspendReportedUser: suspendUser }),
    });
    if (res.ok) {
      const data = await res.json();
      setReports((prev) => prev.map((r) => (r.id === reportId ? data.report : r)));
      router.refresh();
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
          Admin Trust, Verification & Moderation Panel
        </h1>
        <p className="text-sm text-muted-foreground">
          Review masked ID proofs, approve Level 3 portfolio evidence, and resolve reports.
        </p>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs font-bold text-muted-foreground">Workers</div>
            <div className="text-2xl font-extrabold text-secondary">{metrics.totalWorkers}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs font-bold text-muted-foreground">Customers</div>
            <div className="text-2xl font-extrabold text-secondary">{metrics.totalCustomers}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs font-bold text-muted-foreground">Jobs</div>
            <div className="text-2xl font-extrabold text-secondary">{metrics.totalJobs}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs font-bold text-muted-foreground">Pending Verifications</div>
            <div className="text-2xl font-extrabold text-primary">
              {metrics.pendingVerifications}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs font-bold text-muted-foreground">Open Reports</div>
            <div className="text-2xl font-extrabold text-red-700">{metrics.openReports}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-xs font-bold text-muted-foreground">Suspended</div>
            <div className="text-2xl font-extrabold text-secondary">{metrics.suspendedUsers}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="verifications">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="verifications">ID Verifications ({verifications.length})</TabsTrigger>
          <TabsTrigger value="portfolios">Portfolio Queue ({projects.length})</TabsTrigger>
          <TabsTrigger value="reports">Reports ({reports.length})</TabsTrigger>
          <TabsTrigger value="audit">Audit Log ({initialAuditLogs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="verifications" className="space-y-3">
          {verifications.map((v) => (
            <Card key={v.id}>
              <CardContent className="space-y-3 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Link
                      href={`/worker/${v.worker_id_code}`}
                      className="text-base font-extrabold text-secondary hover:text-primary"
                    >
                      {v.worker_name} ({v.worker_id_code})
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      Target: <strong>{v.target_level.toUpperCase()}</strong> • {v.doc_type}:{' '}
                      <code>{v.masked_identifier}</code>
                    </div>
                  </div>
                  <Badge
                    variant={
                      v.status === 'approved'
                        ? 'verified'
                        : v.status === 'rejected'
                        ? 'destructive'
                        : 'warning'
                    }
                  >
                    {v.status.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-sm">{v.submitted_notes}</p>
                {v.status === 'pending' && (
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <Input
                      value={reasons[v.id] ?? ''}
                      onChange={(e) => setReasons({ ...reasons, [v.id]: e.target.value })}
                      placeholder="Approval / rejection reason..."
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="success"
                      size="sm"
                      onClick={() => decideVerification(v.id, 'approved')}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => decideVerification(v.id, 'rejected')}
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="portfolios" className="space-y-3">
          {projects.length === 0 ? (
            <Card className="py-8 text-center">
              <CardContent>All submitted portfolio projects are verified!</CardContent>
            </Card>
          ) : (
            projects.map((p) => (
              <Card key={p.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
                  <div>
                    <div className="font-bold text-secondary">{p.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {p.category} • {p.location_area} • Current state: {p.verification_state}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="success"
                    size="sm"
                    onClick={() => verifyPortfolioProject(p.id)}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Approve L3 Work Evidence
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="reports" className="space-y-3">
          {reports.map((r) => (
            <Card key={r.id}>
              <CardContent className="space-y-3 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-secondary">{r.target_label}</div>
                    <div className="text-xs text-muted-foreground">
                      Reason: <strong>{r.reason}</strong> • Reported by {r.reporter_name}
                    </div>
                  </div>
                  <Badge variant={r.status === 'open' ? 'destructive' : 'verified'}>
                    {r.status.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-sm">{r.details}</p>
                {r.status === 'open' && (
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <Input
                      value={modNotes[r.id] ?? ''}
                      onChange={(e) => setModNotes({ ...modNotes, [r.id]: e.target.value })}
                      placeholder="Moderation note..."
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => moderateReport(r.id, 'resolved', false)}
                    >
                      Resolve
                    </Button>
                    {r.reported_user_id && (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => moderateReport(r.id, 'resolved', true)}
                      >
                        <AlertOctagon className="h-4 w-4" />
                        Resolve & Suspend Account
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => moderateReport(r.id, 'dismissed', false)}
                    >
                      Dismiss
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ClipboardList className="h-4 w-4" />
                Immutable Admin Moderation Audit Trail
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {initialAuditLogs.map((log) => (
                <div key={log.id} className="rounded-xl border p-3">
                  <div className="font-bold text-secondary">
                    {log.action} • {log.entity_id}
                  </div>
                  <div className="text-muted-foreground">
                    {log.summary} — by {log.actor_name} ({new Date(log.created_at).toLocaleString()})
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
