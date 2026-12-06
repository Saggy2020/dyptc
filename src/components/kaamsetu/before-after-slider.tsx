'use client';

import { useState } from 'react';
import Image from 'next/image';
import { MoveHorizontal } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  altTitle: string;
  heightClass?: string;
}

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeLabel = 'Before',
  afterLabel = 'After',
  altTitle,
  heightClass = 'h-60 sm:h-72',
}: BeforeAfterSliderProps) {
  const [splitPct, setSplitPct] = useState(50);

  return (
    <div className="space-y-2">
      <div
        className={`relative w-full select-none overflow-hidden rounded-2xl border bg-muted ${heightClass}`}
      >
        {/* After layer (base) */}
        <Image
          src={afterUrl}
          alt={`${altTitle} — ${afterLabel}`}
          fill
          unoptimized
          className="object-cover"
        />

        {/* Before layer (clipped left portion) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
        >
          <Image
            src={beforeUrl}
            alt={`${altTitle} — ${beforeLabel}`}
            fill
            unoptimized
            className="object-cover"
          />
        </div>

        {/* Labels */}
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-navy-900/80 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-emerald-700/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
          {afterLabel}
        </span>

        {/* Divider line & thumb handle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-white shadow-md"
          style={{ left: `${splitPct}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-primary text-white shadow-lg">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>

        {/* Accessible range control overlay */}
        <input
          type="range"
          min={5}
          max={95}
          value={splitPct}
          onChange={(e) => setSplitPct(Number(e.target.value))}
          aria-label={`Compare before and after photos for ${altTitle}`}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
        <span>Drag slider left/right to compare</span>
        <span>{splitPct}% Before / {100 - splitPct}% After</span>
      </div>
    </div>
  );
}
