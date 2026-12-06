'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Briefcase,
  Compass,
  Home,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { LanguageSwitcher } from './language-switcher';
import { AccessibilityControls } from './accessibility-controls';
import { WorkerIdBadge } from './trust-badges';
import type { AppLocale } from '@/i18n/config';
import type { SessionUser } from '@/types/domain';

interface AppShellProps {
  children: React.ReactNode;
  locale: AppLocale;
  session: SessionUser | null;
  demoMode: boolean;
  unreadNotifications?: number;
}

export function AppShell({
  children,
  locale,
  session,
  demoMode,
  unreadNotifications = 0,
}: AppShellProps) {
  const t = useTranslations();
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  const navItems = [
    { href: '/', label: t('nav.home'), icon: Home },
    { href: '/discover', label: t('nav.discover'), icon: Compass },
    { href: '/jobs', label: t('nav.jobs'), icon: Briefcase },
    { href: '/scan', label: 'QR Scan', icon: QrCode },
    {
      href: session ? '/dashboard' : '/auth',
      label: session ? t('nav.dashboard') : t('nav.signIn'),
      icon: LayoutDashboard,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col pb-20 md:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-primary-foreground focus:shadow-lg"
      >
        Skip to main content
      </a>
      {/* Main Header (includes Top Accessibility & Demo Ribbon inside header landmark) */}
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <div className="border-b bg-navy-900 px-3 py-1.5 text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              {demoMode && (
                <span className="inline-flex items-center gap-1 rounded-full bg-saffron-500/20 px-2.5 py-0.5 font-semibold text-saffron-200 ring-1 ring-saffron-500/40">
                  <ShieldCheck className="h-3.5 w-3.5 text-saffron-400" />
                  {t('common.demoBadge')}
                </span>
              )}
            </div>
            <AccessibilityControls
              labels={{
                largeText: t('common.largeText'),
                highContrast: t('common.highContrast'),
                lowBandwidth: t('common.lowBandwidth'),
              }}
            />
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 focus-visible:rounded-xl">
            <Image
              src="/icons/icon-192.svg"
              alt="KAAM-SETU logo"
              width={40}
              height={40}
              unoptimized
              className="h-10 w-10 rounded-xl shadow-sm"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-secondary">
                  {t('brand.name')}
                </span>
                <span className="hidden rounded-md bg-saffron-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-saffron-700 sm:inline">
                  Beta
                </span>
              </div>
              <p className="hidden text-xs font-medium text-muted-foreground sm:block">
                {t('brand.tagline')}
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {navItems.slice(0, 4).map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
                    active
                      ? 'bg-saffron-50 text-saffron-700'
                      : 'text-foreground/80 hover:bg-muted hover:text-foreground'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher currentLocale={locale} className="hidden sm:inline-flex" />

            {session ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/chat"
                  title="In-App Chat"
                  aria-label="In-App Chat"
                  aria-current={pathname === '/chat' ? 'page' : undefined}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border bg-background hover:bg-muted"
                >
                  <MessageSquare className="h-4 w-4 text-secondary" />
                </Link>
                <Link
                  href="/notifications"
                  title="Notifications"
                  aria-label="Notifications"
                  aria-current={pathname === '/notifications' ? 'page' : undefined}
                  className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border bg-background hover:bg-muted"
                >
                  <Bell className="h-4 w-4 text-secondary" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-extrabold text-white">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>
                <Link
                  href="/dashboard"
                  aria-current={pathname === '/dashboard' ? 'page' : undefined}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border bg-background px-3 py-1.5 text-sm font-semibold hover:bg-muted"
                >
                  <span className="max-w-[100px] truncate">{session.fullName}</span>
                  {session.workerId && (
                    <span className="hidden xl:inline">
                      <WorkerIdBadge workerId={session.workerId} />
                    </span>
                  )}
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  title={t('nav.logout')}
                  aria-label={t('nav.logout')}
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Button asChild size="sm" className="min-h-[42px]">
                <Link href="/auth">{t('nav.signIn')}</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t bg-card py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="font-bold text-secondary">
              {t('brand.name')} — {t('brand.tagline')}
            </p>
            <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
              {t('landing.dpdpBanner')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-muted-foreground">
            <Link href="/impact" className="hover:text-primary">
              Impact
            </Link>
            <span>•</span>
            <Link href="/safety" className="hover:text-primary">
              Safety & Wages
            </Link>
            <span>•</span>
            <Link href="/settings" className="hover:text-primary">
              Settings
            </Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-primary">
              Privacy (DPDP)
            </Link>
            <span>•</span>
            <Link href="/design-system" className="hover:text-primary">
              {t('nav.designSystem')}
            </Link>
            <span>•</span>
            <Link href="/api/health" className="hover:text-primary">
              API Health
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="safe-bottom-nav fixed bottom-0 left-0 right-0 z-50 border-t bg-card/95 px-2 pt-1.5 backdrop-blur md:hidden"
      >
        <div className="grid grid-cols-5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold',
                  active ? 'bg-saffron-50 text-saffron-700' : 'text-muted-foreground'
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
