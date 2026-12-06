'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Globe } from 'lucide-react';
import { LOCALE_REGISTRY, SUPPORTED_LOCALES, type AppLocale } from '@/i18n/config';
import { cn } from '@/lib/utils';

interface LanguageSwitcherProps {
  currentLocale: AppLocale;
  variant?: 'compact' | 'prominent';
  className?: string;
}

export function LanguageSwitcher({
  currentLocale,
  variant = 'compact',
  className,
}: LanguageSwitcherProps) {
  const router = useRouter();
  const [switching, setSwitching] = useState(false);

  async function switchLocale(locale: AppLocale) {
    if (locale === currentLocale || switching) return;
    setSwitching(true);
    try {
      const res = await fetch('/api/locale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale }),
      });
      if (res.ok && typeof document !== 'undefined') {
        document.documentElement.lang = locale;
      }
      router.refresh();
    } catch {
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  return (
    <div
      role="group"
      aria-label="Language selection"
      className={cn(
        'inline-flex items-center gap-1 rounded-xl border bg-card p-1 shadow-sm',
        variant === 'prominent' && 'border-saffron-200 bg-saffron-50/70 p-1.5',
        className
      )}
    >
      <Globe className="ml-1.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
      {SUPPORTED_LOCALES.map((code) => {
        const meta = LOCALE_REGISTRY[code];
        const active = code === currentLocale;
        return (
          <button
            key={code}
            type="button"
            disabled={switching}
            onClick={() => switchLocale(code)}
            aria-pressed={active}
            className={cn(
              'min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-bold transition-all sm:text-sm',
              active
                ? 'bg-secondary text-secondary-foreground shadow-sm'
                : 'text-foreground/80 hover:bg-muted hover:text-foreground',
              variant === 'prominent' && 'min-h-[42px] px-3.5'
            )}
          >
            {meta.nativeLabel}
          </button>
        );
      })}
    </div>
  );
}
