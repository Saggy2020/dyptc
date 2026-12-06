'use client';

import { useEffect, useState } from 'react';
import { Download, Moon, Share2, ShieldCheck, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { LanguageSwitcher } from '@/components/kaamsetu/language-switcher';
import { AccessibilityControls } from '@/components/kaamsetu/accessibility-controls';
import { DpdpDeleteButton } from '@/components/kaamsetu/dpdp-delete-button';
import type { AppLocale } from '@/i18n/config';

export function SettingsClient({
  locale,
  isLoggedIn,
  userName,
}: {
  locale: AppLocale;
  isLoggedIn: boolean;
  userName?: string;
}) {
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains('dark'));
  }, []);

  function toggleDarkMode(checked: boolean) {
    setDarkMode(checked);
    document.documentElement.classList.toggle('dark', checked);
  }

  function handleWhatsAppReferral() {
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    const text = `Build your verified Digital Worker ID & Work Portfolio free on KAAM-SETU! ${url}/auth?role=worker`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
          Settings, Language & Privacy (DPDP)
        </h1>
        <p className="text-sm text-muted-foreground">
          Customize language, readability, low-bandwidth preferences, and your personal data
          controls.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">1. Language & Accessibility</CardTitle>
          <CardDescription>
            Switch seamlessly between English, हिन्दी, and मराठी, or enable high-legibility modes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-bold">Preferred Language</span>
            <LanguageSwitcher currentLocale={locale} variant="prominent" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <span className="text-sm font-bold">Display & Low-Data Modes</span>
            <AccessibilityControls
              labels={{
                largeText: 'Large Text',
                highContrast: 'High Contrast',
                lowBandwidth: 'Low-Data Mode',
              }}
            />
          </div>

          <label className="flex items-center justify-between border-t pt-4 text-sm font-bold">
            <span className="inline-flex items-center gap-2">
              {darkMode ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              Dark Mode (Optional)
            </span>
            <Switch checked={darkMode} onCheckedChange={toggleDarkMode} />
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
            2. DPDP Act (India) Data Rights & Community Referral
          </CardTitle>
          <CardDescription>
            {isLoggedIn
              ? `Signed in as ${userName}. Download a copy of your data or delete your session anytime.`
              : 'Sign in to export or delete your personal profile data.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {isLoggedIn && (
              <Button asChild variant="outline" size="sm">
                <a href="/api/account/export" download>
                  <Download className="h-4 w-4" />
                  Export My Data (JSON)
                </a>
              </Button>
            )}
            <Button type="button" variant="success" size="sm" onClick={handleWhatsAppReferral}>
              <Share2 className="h-4 w-4" />
              Invite Workers on WhatsApp
            </Button>
          </div>
          {isLoggedIn && <DpdpDeleteButton label="Delete My Data (DPDP)" />}
        </CardContent>
      </Card>
    </div>
  );
}
