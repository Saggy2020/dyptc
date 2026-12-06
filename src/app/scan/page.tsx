import { QrScannerClient } from '@/components/kaamsetu/qr-scanner-client';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Scan & Verify Worker QR Identity',
  description:
    'Verify any KAAM-SETU Worker ID card instantly by camera QR scan or ID lookup to inspect live Bharosa trust tiers.',
};

export default function ScanPage() {
  return <QrScannerClient />;
}
