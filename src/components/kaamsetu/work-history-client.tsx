'use client';

import { useState } from 'react';
import { Award, CheckCircle2, Download, FileBadge2, QrCode } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { WorkerIdBadge } from '@/components/kaamsetu/trust-badges';
import { formatINR } from '@/lib/utils';
import type { WorkHistorySeed, WorkerSeed } from '@/types/domain';

interface WorkHistoryClientProps {
  worker: WorkerSeed;
  history: WorkHistorySeed[];
}

export function WorkHistoryClient({ worker, history }: WorkHistoryClientProps) {
  const [downloading, setDownloading] = useState(false);

  const totalDays = history.reduce((acc, h) => acc + h.duration_days, 0);
  const totalConfirmedEarnings = history.reduce((acc, h) => acc + h.wage_paid_inr, 0);

  async function downloadCertificatePdf(singleEntry?: WorkHistorySeed) {
    setDownloading(true);
    try {
      const [qrMod, { jsPDF }] = await Promise.all([
        import('qrcode'),
        import('jspdf'),
      ]);
      const QRCode = qrMod.default ?? qrMod;
      const verifyUrl = `${window.location.origin}/worker/${worker.worker_id}`;
      const qrData = await QRCode.toDataURL(verifyUrl, {
        width: 280,
        margin: 1,
        color: { dark: '#0F2A4A', light: '#FFFFFF' },
      });

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

      // Header Banner
      doc.setFillColor(15, 42, 74);
      doc.rect(0, 0, 210, 34, 'F');
      doc.setFillColor(232, 93, 4);
      doc.rect(0, 34, 210, 3, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('KAAM-SETU', 16, 15);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('OFFICIAL DIGITAL WORK EXPERIENCE CERTIFICATE', 16, 23);
      doc.text('Har Hunar Ki Pehchaan. Har Worker Ko Kaam.', 16, 29);

      // Certificate Metadata
      doc.setTextColor(15, 42, 74);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('TO WHOMSOEVER IT MAY CONCERN', 16, 50);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(31, 41, 55);
      const introLines = doc.splitTextToSize(
        `This is to certify that ${worker.full_name} (Digital Worker ID: ${worker.worker_id}), a verified ${worker.occupation_en} based in ${worker.area}, ${worker.city} (${worker.pincode}), has built a verified employment record on KAAM-SETU with a Bharosa Trust Score of ${worker.bharosa_score}/100 and ${worker.rating_avg.toFixed(1)}/5 customer rating.`,
        130
      );
      doc.text(introLines, 16, 60);

      // QR Box
      doc.setDrawColor(200, 210, 225);
      doc.rect(154, 44, 40, 48);
      doc.addImage(qrData, 'PNG', 157, 47, 34, 34);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.text('SCAN TO VERIFY', 174, 86, { align: 'center' });
      doc.text(worker.worker_id, 174, 90, { align: 'center' });

      // Summary Strip
      doc.setFillColor(250, 248, 245);
      doc.roundedRect(16, 98, 178, 18, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 42, 74);
      doc.text(`Verification Tier: ${worker.verification_level.toUpperCase()}`, 22, 109);
      doc.text(`Total Confirmed Projects: ${singleEntry ? 1 : history.length}`, 86, 109);
      doc.text(`Verified Days: ${singleEntry ? singleEntry.duration_days : totalDays}`, 152, 109);

      // Work History Entries
      doc.setFontSize(12);
      doc.text('Verified Employment & Project Record', 16, 128);

      const rows = singleEntry ? [singleEntry] : history;
      let y = 136;
      rows.slice(0, 8).forEach((item, idx) => {
        doc.setFillColor(idx % 2 === 0 ? 248 : 255, 250, 252);
        doc.rect(16, y, 178, 16, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 42, 74);
        doc.text(`${idx + 1}. ${item.job_title}`, 20, y + 6);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        doc.text(
          `Employer: ${item.employer_name} | ${item.area}, ${item.city} | ${item.start_date} to ${item.end_date} (${item.duration_days}d) | Cert: ${item.certificate_code}`,
          20,
          y + 12
        );
        y += 18;
      });

      // Purpose Footer
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(
        'Issued digitally for micro-credit / bank loan assessment, BOCW welfare schemes, and employer credential verification.',
        16,
        274
      );
      doc.text(`Live verification link: ${verifyUrl}`, 16, 280);

      doc.save(
        singleEntry
          ? `${singleEntry.certificate_code}-${worker.worker_id}.pdf`
          : `${worker.worker_id}-Work-Experience-Certificate.pdf`
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
              Digital Work History & Certificates
            </h1>
            <WorkerIdBadge workerId={worker.worker_id} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Confirmed employment timeline usable for bank loans, welfare schemes, and new jobs.
          </p>
        </div>

        <Button type="button" size="lg" disabled={downloading} onClick={() => downloadCertificatePdf()}>
          <Download className="h-4 w-4" />
          {downloading ? 'Generating PDF...' : 'Download Full Experience Certificate (PDF)'}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <div className="text-xs font-bold text-muted-foreground">Confirmed Work Records</div>
            <div className="mt-1 text-2xl font-extrabold text-secondary">{history.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="text-xs font-bold text-muted-foreground">Verified Work Days</div>
            <div className="mt-1 text-2xl font-extrabold text-primary">{totalDays} days</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="text-xs font-bold text-muted-foreground">Documented Income</div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-700">
              {formatINR(totalConfirmedEarnings)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileBadge2 className="h-5 w-5 text-primary" />
            Employment Record Timeline
          </CardTitle>
          <CardDescription>
            Each certificate includes an embedded QR code linking to {worker.full_name}&apos;s live
            KAAM-SETU record.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Confirm completed jobs with customers on KAAM-SETU to auto-build verified work
              certificates.
            </p>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="verified">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Platform Confirmed
                    </Badge>
                    <span className="font-mono text-xs font-bold text-secondary">
                      {item.certificate_code}
                    </span>
                  </div>
                  <h2 className="font-bold text-secondary">{item.job_title}</h2>
                  <p className="text-xs text-muted-foreground">
                    Employer: {item.employer_name} • {item.area}, {item.city} • {item.start_date} to{' '}
                    {item.end_date} ({item.duration_days} days) • {formatINR(item.wage_paid_inr)}
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={downloading}
                  onClick={() => downloadCertificatePdf(item)}
                >
                  <QrCode className="h-4 w-4" />
                  Certificate PDF
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="border-emerald-200 bg-emerald-50/40">
        <CardContent className="flex items-start gap-3 pt-5 text-xs text-emerald-900">
          <Award className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
          <div>
            <strong>Financial Inclusion Ready:</strong> Verified work certificates serve as proof of
            income and steady livelihood when applying for micro-credit, tool loans, or state
            construction worker welfare boards.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
