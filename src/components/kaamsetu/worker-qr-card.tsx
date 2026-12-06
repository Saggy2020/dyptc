'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  Check,
  Copy,
  Download,
  Share2,
  Smartphone,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { buildWorkerProfilePath, buildWorkerQrPayload } from '@/lib/qr/worker-qr';
import type { WorkerSeed } from '@/types/domain';

interface WorkerQrCardProps {
  worker: WorkerSeed;
  occupationLabel: string;
}

export function WorkerQrCard({ worker, occupationLabel }: WorkerQrCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [a2hsTip, setA2hsTip] = useState(false);

  const profilePath = buildWorkerProfilePath(worker.worker_id);
  const getShareUrl = () =>
    typeof window !== 'undefined'
      ? buildWorkerQrPayload(window.location.origin, worker.worker_id)
      : profilePath;

  useEffect(() => {
    const url = `${window.location.origin}${profilePath}`;
    import('qrcode')
      .then((mod) => {
        const QR = mod.default ?? mod;
        return QR.toDataURL(url, {
          width: 320,
          margin: 2,
          color: { dark: '#0F2A4A', light: '#FFFFFF' },
        });
      })
      .then(setQrDataUrl)
      .catch(() => undefined);
  }, [profilePath]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(getShareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  }

  function handleWhatsAppShare() {
    const url = getShareUrl();
    const text = `KAAM-SETU Verified Digital Worker ID\nName: ${worker.full_name}\nTrade: ${occupationLabel}\nWorker ID: ${worker.worker_id}\nBharosa Score: ${worker.bharosa_score}/100\nView portfolio & QR card: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }

  async function handleDownloadPdfCard() {
    setDownloading(true);
    try {
      const [qrMod, { jsPDF }] = await Promise.all([
        import('qrcode'),
        import('jspdf'),
      ]);
      const QRCode = qrMod.default ?? qrMod;
      const shareUrl = getShareUrl();
      const qr =
        qrDataUrl ||
        (await QRCode.toDataURL(shareUrl, {
          width: 320,
          margin: 1,
          color: { dark: '#0F2A4A', light: '#FFFFFF' },
        }));

      // A6 landscape ID card (148mm x 105mm) — crisp & printable on any phone/shop printer
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a6',
      });

      // Header band (Deep Trust Blue)
      doc.setFillColor(15, 42, 74);
      doc.rect(0, 0, 148, 28, 'F');

      // Saffron accent stripe
      doc.setFillColor(232, 93, 4);
      doc.rect(0, 28, 148, 3, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text('KAAM-SETU', 10, 12);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text('DIGITAL WORKER IDENTITY CARD', 10, 18);
      doc.text('Har Hunar Ki Pehchaan. Har Worker Ko Kaam.', 10, 23);

      // Verification pill
      const badgeLabel =
        worker.verification_level === 'level_3'
          ? 'L3 WORK & ID VERIFIED'
          : worker.verification_level === 'level_2'
          ? 'L2 ID VERIFIED'
          : 'L1 PHONE VERIFIED';
      doc.setFillColor(21, 128, 61);
      doc.roundedRect(96, 8, 44, 10, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text(badgeLabel, 118, 14.5, { align: 'center' });

      // Body area
      doc.setFillColor(250, 248, 245);
      doc.rect(0, 31, 148, 74, 'F');

      // Worker details
      doc.setTextColor(15, 42, 74);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.text(worker.full_name, 10, 44);

      doc.setTextColor(200, 75, 0);
      doc.setFontSize(10.5);
      doc.text(occupationLabel, 10, 51);

      doc.setTextColor(55, 65, 81);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(`Worker ID: ${worker.worker_id}`, 10, 60);
      doc.text(`Location: ${worker.area}, ${worker.city} - ${worker.pincode}`, 10, 66);
      doc.text(`Experience: ${worker.years_experience} years | Rating: ${worker.rating_avg}/5`, 10, 72);

      // Bharosa score box
      doc.setFillColor(238, 243, 249);
      doc.roundedRect(10, 78, 52, 16, 2, 2, 'F');
      doc.setTextColor(15, 42, 74);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text('BHAROSA SCORE', 14, 84);
      doc.setTextColor(21, 128, 61);
      doc.setFontSize(12);
      doc.text(`${worker.bharosa_score} / 100`, 14, 91);

      // Embedded QR Code
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(96, 37, 42, 50, 2, 2, 'F');
      doc.addImage(qr, 'PNG', 99, 40, 36, 36);
      doc.setTextColor(15, 42, 74);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.text('SCAN TO VERIFY LIVE', 117, 82, { align: 'center' });

      // Footer
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(
        `Verify authenticity anytime at ${shareUrl}`,
        10,
        100
      );

      doc.save(`${worker.worker_id}-KAAM-SETU-ID.pdf`);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Card className="border-2 border-navy-100">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base text-secondary">
          <ShieldCheck className="h-5 w-5 text-emerald-700" />
          QR Digital Identity & Printable ID Card
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col items-center rounded-2xl border bg-white p-4 text-center">
          {qrDataUrl ? (
            <Image
              src={qrDataUrl}
              alt={`QR code for ${worker.worker_id}`}
              width={176}
              height={176}
              unoptimized
              className="h-44 w-44 rounded-xl"
            />
          ) : (
            <div className="flex h-40 w-40 items-center justify-center rounded-xl bg-muted text-xs text-muted-foreground">
              Generating QR...
            </div>
          )}
          <div className="mt-2 font-mono text-xs font-extrabold text-secondary">
            {worker.worker_id}
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Scan on-site to verify live trust status & work portfolio
          </p>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Button type="button" onClick={handleDownloadPdfCard} disabled={downloading}>
            <Download className="h-4 w-4" />
            {downloading ? 'Preparing PDF...' : 'Download ID Card (PDF)'}
          </Button>
          <Button type="button" variant="success" onClick={handleWhatsAppShare}>
            <Share2 className="h-4 w-4" />
            Share on WhatsApp
          </Button>
          <Button type="button" variant="outline" onClick={handleCopy}>
            {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Link Copied!' : 'Copy Profile Link'}
          </Button>
          <Button type="button" variant="outline" onClick={() => setA2hsTip(!a2hsTip)}>
            <Smartphone className="h-4 w-4" />
            Add to Home Screen
          </Button>
        </div>

        {a2hsTip && (
          <div className="rounded-xl border bg-saffron-50 p-3 text-xs text-secondary">
            <strong>Save as Digital Card on Phone:</strong> Tap your browser menu (⋮ or Share) and
            choose <em>&ldquo;Add to Home screen&rdquo;</em> or <em>&ldquo;Install KAAM-SETU&rdquo;</em> for
            instant offline access on site.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
