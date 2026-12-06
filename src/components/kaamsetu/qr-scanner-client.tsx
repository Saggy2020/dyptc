'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  AlertOctagon,
  Camera,
  CheckCircle2,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { WorkerIdBadge } from '@/components/kaamsetu/trust-badges';

interface VerifyResult {
  found: boolean;
  status: 'valid' | 'suspended' | 'unverified' | 'invalid';
  workerId?: string;
  fullName?: string;
  avatarUrl?: string;
  occupation?: string;
  city?: string;
  area?: string;
  verificationLevel?: string;
  bharosaScore?: number;
  ratingAvg?: number;
  portfolioCount?: number;
  jobsCompleted?: number;
  qrScansCount?: number;
  message?: string;
}

export function QrScannerClient() {
  const [scanning, setScanning] = useState(false);
  const [manualId, setManualId] = useState('KS-MH-26-A7K2P9');
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => undefined);
      }
    };
  }, []);

  function extractWorkerId(rawText: string): string {
    const trimmed = rawText.trim();
    const match = trimmed.match(/KS-[A-Z]{2}-\d{2}-[A-Z0-9]{6}/i);
    if (match) return match[0].toUpperCase();
    const parts = trimmed.split('/worker/');
    if (parts[1]) return parts[1].split(/[?#]/)[0].toUpperCase();
    return trimmed.toUpperCase();
  }

  async function verifyWorkerCode(rawText: string) {
    const code = extractWorkerId(rawText);
    setChecking(true);
    setScanError(null);
    try {
      const res = await fetch(`/api/workers/${encodeURIComponent(code)}/verify-status`);
      const data = (await res.json()) as VerifyResult;
      setResult(data);
    } catch {
      setScanError('Unable to reach live verification check.');
    } finally {
      setChecking(false);
    }
  }

  async function startCameraScan() {
    setScanError(null);
    setResult(null);
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const instance = new Html5Qrcode('kaamsetu-qr-reader');
      scannerRef.current = instance;
      setScanning(true);
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          await instance.stop().catch(() => undefined);
          setScanning(false);
          await verifyWorkerCode(decodedText);
        },
        () => undefined
      );
    } catch {
      setScanning(false);
      setScanError(
        'Camera permission denied or camera unavailable. Upload a QR image or enter Worker ID manually below.'
      );
    }
  }

  async function stopCameraScan() {
    if (scannerRef.current) {
      await scannerRef.current.stop().catch(() => undefined);
      scannerRef.current = null;
    }
    setScanning(false);
  }

  async function handleImageQrUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError(null);
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const instance = new Html5Qrcode('kaamsetu-qr-file-tmp');
      const decodedText = await instance.scanFile(file, true);
      instance.clear();
      await verifyWorkerCode(decodedText);
    } catch {
      setScanError('Could not read a valid KAAM-SETU QR code from that image.');
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
          On-Site Worker QR Verification Scanner
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Scan any KAAM-SETU physical ID card or digital QR to run a live authenticity check and
          inspect real work portfolios before hiring.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Camera + File QR Scanner */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <QrCode className="h-5 w-5 text-primary" />
              Camera / Photo QR Scan
            </CardTitle>
            <CardDescription>
              Detects live card status (Valid / Unverified / Suspended) to prevent forged cards.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              id="kaamsetu-qr-reader"
              className="flex min-h-[220px] items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed bg-muted/40 text-xs text-muted-foreground"
            >
              {!scanning && 'Camera preview appears here when scanning'}
            </div>
            <div id="kaamsetu-qr-file-tmp" className="hidden" />

            <div className="flex flex-wrap gap-2">
              {!scanning ? (
                <Button type="button" onClick={startCameraScan} className="flex-1">
                  <Camera className="h-4 w-4" />
                  Start Camera Scan
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={stopCameraScan}
                  className="flex-1"
                >
                  Stop Scanner
                </Button>
              )}

              <label className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border-2 bg-card px-4 text-sm font-semibold hover:bg-muted">
                <Upload className="h-4 w-4" />
                <span>Scan QR Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageQrUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {scanError && (
              <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                {scanError}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Manual Worker ID Lookup */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Search className="h-5 w-5 text-secondary" />
              Instant Worker ID Verification
            </CardTitle>
            <CardDescription>
              No camera? Enter the printed ID (e.g. <code>KS-MH-26-A7K2P9</code>) to verify live.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                verifyWorkerCode(manualId);
              }}
              className="flex gap-2"
            >
              <Input
                value={manualId}
                onChange={(e) => setManualId(e.target.value)}
                placeholder="KS-MH-26-A7K2P9"
                className="font-mono uppercase"
              />
              <Button type="submit" variant="secondary" disabled={checking}>
                {checking ? 'Checking...' : 'Verify'}
              </Button>
            </form>

            <div className="space-y-1.5 text-xs text-muted-foreground">
              <div className="font-semibold text-foreground">Try sample seeded Worker IDs:</div>
              <div className="flex flex-wrap gap-1.5">
                {['KS-MH-26-A7K2P9', 'KS-MH-26-C9N3T5', 'KS-KA-26-V3H4K7'].map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setManualId(id);
                      verifyWorkerCode(id);
                    }}
                    className="rounded-lg border bg-muted/50 px-2.5 py-1 font-mono font-bold text-secondary hover:bg-saffron-50"
                  >
                    {id}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Verification Output */}
      {result && (
        <Card
          className={`border-2 ${
            result.status === 'valid'
              ? 'border-emerald-300 bg-emerald-50/40'
              : result.status === 'unverified'
              ? 'border-amber-300 bg-amber-50/40'
              : 'border-red-300 bg-red-50/40'
          }`}
        >
          <CardContent className="pt-6">
            {result.found && result.workerId ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  {result.avatarUrl && (
                    <Image
                      src={result.avatarUrl}
                      alt={result.fullName ?? 'Worker'}
                      width={68}
                      height={68}
                      unoptimized
                      className="h-16 w-16 rounded-2xl border-2 border-white shadow"
                    />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {result.status === 'valid' ? (
                        <Badge variant="verified">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          LIVE STATUS: VALID & VERIFIED
                        </Badge>
                      ) : result.status === 'unverified' ? (
                        <Badge variant="warning">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          LIVE STATUS: UNVERIFIED
                        </Badge>
                      ) : (
                        <Badge variant="destructive">
                          <AlertOctagon className="h-3.5 w-3.5" />
                          LIVE STATUS: SUSPENDED
                        </Badge>
                      )}
                      <WorkerIdBadge workerId={result.workerId} />
                    </div>
                    <h2 className="mt-2 text-xl font-extrabold text-secondary">
                      {result.fullName}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {result.occupation} • {result.area}, {result.city} • Bharosa:{' '}
                      <strong>{result.bharosaScore}/100</strong> • {result.jobsCompleted} jobs
                      completed (Scans logged: {result.qrScansCount})
                    </p>
                  </div>
                </div>
                <Button asChild size="lg">
                  <Link href={`/worker/${result.workerId}`}>
                    <CheckCircle2 className="h-4 w-4" />
                    Open Full Portfolio
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-red-800">
                <AlertOctagon className="h-6 w-6 shrink-0" />
                <div>
                  <div className="font-bold">Unrecognized / Invalid QR Identity</div>
                  <p className="text-xs">{result.message}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
