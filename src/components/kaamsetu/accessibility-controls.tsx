'use client';

import { useEffect, useState } from 'react';
import { Contrast, Type, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AccessibilityPrefs {
  largeText: boolean;
  highContrast: boolean;
  lowBandwidth: boolean;
}

const STORAGE_KEY = 'kaamsetu_a11y_prefs';

export function AccessibilityControls({
  labels,
}: {
  labels: { largeText: string; highContrast: string; lowBandwidth: string };
}) {
  const [prefs, setPrefs] = useState<AccessibilityPrefs>({
    largeText: false,
    highContrast: false,
    lowBandwidth: false,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<AccessibilityPrefs>;
        const next: AccessibilityPrefs = {
          largeText: Boolean(parsed.largeText),
          highContrast: Boolean(parsed.highContrast),
          lowBandwidth: Boolean(parsed.lowBandwidth),
        };
        setPrefs(next);
        applyHtmlClasses(next);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  function applyHtmlClasses(next: AccessibilityPrefs) {
    const html = document.documentElement;
    html.classList.toggle('text-scale-lg', next.largeText);
    html.classList.toggle('high-contrast', next.highContrast);
    html.dataset.lowBandwidth = next.lowBandwidth ? 'true' : 'false';
  }

  function toggle(key: keyof AccessibilityPrefs) {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    applyHtmlClasses(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => toggle('largeText')}
        aria-pressed={prefs.largeText}
        className={cn(
          'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
          prefs.largeText
            ? 'border-primary bg-primary text-primary-foreground'
            : 'bg-card text-foreground hover:bg-muted'
        )}
      >
        <Type className="h-3.5 w-3.5" />
        <span>{labels.largeText}</span>
      </button>

      <button
        type="button"
        onClick={() => toggle('highContrast')}
        aria-pressed={prefs.highContrast}
        className={cn(
          'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
          prefs.highContrast
            ? 'border-secondary bg-secondary text-secondary-foreground'
            : 'bg-card text-foreground hover:bg-muted'
        )}
      >
        <Contrast className="h-3.5 w-3.5" />
        <span>{labels.highContrast}</span>
      </button>

      <button
        type="button"
        onClick={() => toggle('lowBandwidth')}
        aria-pressed={prefs.lowBandwidth}
        className={cn(
          'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
          prefs.lowBandwidth
            ? 'border-emerald-700 bg-emerald-700 text-white'
            : 'bg-card text-foreground hover:bg-muted'
        )}
      >
        <WifiOff className="h-3.5 w-3.5" />
        <span>{labels.lowBandwidth}</span>
      </button>
    </div>
  );
}
