'use client';

import { useState } from 'react';
import { Briefcase, HardHat, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

type FlowRole = 'worker' | 'customer' | 'verifier';

interface HowItWorksTabsProps {
  labels: {
    roleWorkerTab: string;
    roleCustomerTab: string;
    roleVerifierTab: string;
    workerSteps: [string, string, string];
    customerSteps: [string, string, string];
    verifierSteps: [string, string, string];
  };
}

export function HowItWorksTabs({ labels }: HowItWorksTabsProps) {
  const [role, setRole] = useState<FlowRole>('worker');

  const tabs: Array<{ id: FlowRole; label: string; Icon: typeof HardHat; steps: [string, string, string] }> = [
    { id: 'worker', label: labels.roleWorkerTab, Icon: HardHat, steps: labels.workerSteps },
    { id: 'customer', label: labels.roleCustomerTab, Icon: Briefcase, steps: labels.customerSteps },
    { id: 'verifier', label: labels.roleVerifierTab, Icon: ShieldCheck, steps: labels.verifierSteps },
  ];

  const activeTab = tabs.find((t) => t.id === role) ?? tabs[0]!;

  return (
    <div className="mt-8 rounded-2xl border bg-muted/40 p-5">
      <div role="tablist" aria-label="Interactive workflow by role" className="flex flex-wrap gap-2">
        {tabs.map(({ id, label, Icon }) => {
          const selected = id === role;
          return (
            <button
              key={id}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`tabpanel-${id}`}
              onClick={() => setRole(id)}
              className={cn(
                'inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-colors sm:text-sm',
                selected
                  ? 'border-secondary bg-secondary text-secondary-foreground shadow-sm'
                  : 'border-border bg-card text-foreground hover:bg-muted'
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      <div
        id={`tabpanel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab.id}`}
        className="mt-4"
      >
        <ol className="grid gap-3 md:grid-cols-3">
          {activeTab.steps.map((stepText, idx) => (
            <li
              key={stepText}
              className="flex items-start gap-3 rounded-xl border bg-card p-3.5 text-sm leading-relaxed"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-saffron-100 text-xs font-extrabold text-saffron-700">
                {idx + 1}
              </span>
              <span className="text-foreground">{stepText}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
