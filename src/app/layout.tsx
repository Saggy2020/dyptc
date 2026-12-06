import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { AppShell } from '@/components/kaamsetu/app-shell';
import { PwaRegister } from '@/components/kaamsetu/pwa-register';
import { getCurrentSession } from '@/lib/auth/session';
import { isDemoMode } from '@/lib/env';
import { getDemoStore } from '@/lib/store/demo-store';
import type { AppLocale } from '@/i18n/config';
import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://dyptc.vercel.app'),
  title: {
    default: 'KAAM-SETU — Har Hunar Ki Pehchaan. Har Worker Ko Kaam.',
    template: '%s | KAAM-SETU',
  },
  description:
    'Digital professional identity, verified work portfolio, and fair local employment ecosystem for India’s skilled and semi-skilled workforce.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon-192.svg',
    apple: '/icons/icon-192.svg',
  },
  openGraph: {
    type: 'website',
    siteName: 'KAAM-SETU',
    title: 'KAAM-SETU — Digital Worker Identity & Verified Portfolio Platform',
    description:
      'QR-verified Worker IDs, before/after work portfolios, Bharosa trust scores, multilingual voice onboarding, and fair-wage benchmarks across India.',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KAAM-SETU — Har Hunar Ki Pehchaan',
    description:
      'QR-verified Worker IDs, portfolios, and fair local jobs for India’s skilled tradespeople.',
  },
};

export const viewport: Viewport = {
  themeColor: '#E85D04',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, messages, session] = await Promise.all([
    getLocale(),
    getMessages(),
    getCurrentSession(),
  ]);

  const unreadNotifications = session
    ? getDemoStore().notifications.filter((n) => n.user_id === session.id && !n.is_read).length
    : 0;

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="font-sans">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <PwaRegister />
          <AppShell
            locale={locale as AppLocale}
            session={session}
            demoMode={isDemoMode()}
            unreadNotifications={unreadNotifications}
          >
            {children}
          </AppShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
