import Link from 'next/link';
import { ShieldCheck, Lock, FileDown, Trash2, PhoneOff, KeyRound } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Privacy & DPDP Policy | KAAM-SETU',
  description:
    'India DPDP Act aligned privacy notice, consent architecture, data portability, and account erasure rights on KAAM-SETU.',
};

const POLICY_SECTIONS = [
  {
    icon: KeyRound,
    title: '1. Data Minimization & Aadhaar Safety',
    body: 'KAAM-SETU never collects, accepts, or stores full 12-digit Aadhaar numbers anywhere on the platform. Identity checks use masked last-4 digits paired with alternative ID options (PAN, e-Shram UAN, Voter ID, Driving License, or Skill India certificates).',
  },
  {
    icon: PhoneOff,
    title: '2. Consent-Gated Phone & Location Sharing',
    body: 'Worker phone numbers and precise doorstep coordinates remain masked by default. Contact details are revealed only when a worker enables public phone sharing OR accepts/engages in an active hire relationship.',
  },
  {
    icon: Lock,
    title: '3. EXIF Metadata Stripping & Secure Uploads',
    body: 'Uploaded JPEG portfolio and profile images undergo binary MIME/magic-byte verification and automatic JPEG APP1 EXIF/GPS metadata stripping before storage, protecting worker home locations.',
  },
  {
    icon: FileDown,
    title: '4. Right to Access & Data Portability',
    body: 'Under India’s Digital Personal Data Protection (DPDP) Act, you can download a structured JSON bundle containing your account, worker profile, portfolio, work history, applications, and consent record at any time from Settings.',
  },
  {
    icon: Trash2,
    title: '5. Right to Erasure (Account Deletion)',
    body: 'You may request complete account erasure from Settings or via authenticated deletion. Erasure removes your worker profile, portfolio media, messages, endorsements, saved lists, notifications, and active session.',
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold text-white">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          India DPDP Act Aligned Notice
        </div>
        <h1 className="mt-3 text-3xl font-extrabold text-secondary">
          Privacy Policy & Worker Data Rights
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          KAAM-SETU empowers skilled Indian workers with verifiable careers while keeping
          personal identity, phone contact, and location data strictly under their consent.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {POLICY_SECTIONS.map(({ icon: Icon, title, body }) => (
          <Card key={title} className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle as="h2" className="flex items-center gap-2 text-base font-bold text-secondary">
                <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                {title}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-muted-foreground">
              {body}
            </CardContent>
          </Card>
        ))}

        <Card className="shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle as="h2" className="text-base font-bold text-secondary">
              6. Data Grievance & Security Contact
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              For consent withdrawal, correction requests, or security disclosures, contact the
              KAAM-SETU Data Grievance Officer at{' '}
              <span className="font-semibold text-foreground">privacy@kaamsetu.in</span> or
              review <Link href="/.well-known/security.txt" className="text-primary underline">security.txt</Link>.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button asChild size="sm" variant="secondary">
                <Link href="/settings">Open Privacy & Export Controls</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/discover">Browse Verified Workers</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
