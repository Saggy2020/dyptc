'use client';

import { Input } from '@/components/ui/input';
import { formatINR } from '@/lib/utils';
import type { AvailabilityStatus, LanguageCode, VerificationLevel } from '@/types/domain';

interface WorkerFilterPanelProps {
  pincode: string;
  onPincodeChange: (v: string) => void;
  minExp: number;
  onMinExpChange: (v: number) => void;
  availability: AvailabilityStatus | 'all';
  onAvailabilityChange: (v: AvailabilityStatus | 'all') => void;
  verification: VerificationLevel | 'all';
  onVerificationChange: (v: VerificationLevel | 'all') => void;
  maxWage: number;
  onMaxWageChange: (v: number) => void;
  minRating: number;
  onMinRatingChange: (v: number) => void;
  language: LanguageCode | 'all';
  onLanguageChange: (v: LanguageCode | 'all') => void;
  radiusKm: number;
  onRadiusKmChange: (v: number) => void;
  hasPortfolio: boolean;
  onTogglePortfolio: () => void;
  hasOwnTools: boolean;
  onToggleTools: () => void;
  hasOwnTransport: boolean;
  onToggleTransport: () => void;
  savedOnly: boolean;
  savedCount: number;
  onToggleSavedOnly: () => void;
}

export function WorkerFilterPanel(props: WorkerFilterPanelProps) {
  return (
    <div className="grid gap-3 border-t pt-4 sm:grid-cols-2 md:grid-cols-4">
      <div>
        <label htmlFor="flt-pin" className="mb-1 block text-xs font-bold">
          Pincode
        </label>
        <Input
          id="flt-pin"
          value={props.pincode}
          onChange={(e) => props.onPincodeChange(e.target.value)}
          placeholder="e.g. 411038"
          maxLength={6}
        />
      </div>
      <div>
        <label htmlFor="flt-exp" className="mb-1 block text-xs font-bold">
          Min Experience
        </label>
        <select
          id="flt-exp"
          value={props.minExp}
          onChange={(e) => props.onMinExpChange(Number(e.target.value))}
          className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm"
        >
          <option value={0}>Any Experience</option>
          <option value={3}>3+ years</option>
          <option value={5}>5+ years</option>
          <option value={10}>10+ years</option>
        </select>
      </div>
      <div>
        <label htmlFor="flt-avail" className="mb-1 block text-xs font-bold">
          Availability
        </label>
        <select
          id="flt-avail"
          value={props.availability}
          onChange={(e) => props.onAvailabilityChange(e.target.value as AvailabilityStatus | 'all')}
          className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm"
        >
          <option value="all">Any Status</option>
          <option value="available_now">Available Now</option>
          <option value="available_from_date">Available Soon</option>
        </select>
      </div>
      <div>
        <label htmlFor="flt-ver" className="mb-1 block text-xs font-bold">
          Verification Level
        </label>
        <select
          id="flt-ver"
          value={props.verification}
          onChange={(e) => props.onVerificationChange(e.target.value as VerificationLevel | 'all')}
          className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm"
        >
          <option value="all">All Levels</option>
          <option value="level_2">Level 2+ (ID Verified)</option>
          <option value="level_3">Level 3 (Work & ID Verified)</option>
        </select>
      </div>
      <div>
        <label htmlFor="flt-wage" className="mb-1 block text-xs font-bold">
          Max Daily Wage: {props.maxWage >= 2000 ? 'Any' : formatINR(props.maxWage)}
        </label>
        <input
          id="flt-wage"
          type="range"
          min={600}
          max={2000}
          step={50}
          value={props.maxWage}
          onChange={(e) => props.onMaxWageChange(Number(e.target.value))}
          className="w-full"
        />
      </div>
      <div>
        <label htmlFor="flt-rating" className="mb-1 block text-xs font-bold">
          Min Rating
        </label>
        <select
          id="flt-rating"
          value={props.minRating}
          onChange={(e) => props.onMinRatingChange(Number(e.target.value))}
          className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm"
        >
          <option value={0}>Any Rating</option>
          <option value={4.5}>4.5 ★ & up</option>
          <option value={4.8}>4.8 ★ & up</option>
        </select>
      </div>
      <div>
        <label htmlFor="flt-lang" className="mb-1 block text-xs font-bold">
          Language Spoken
        </label>
        <select
          id="flt-lang"
          value={props.language}
          onChange={(e) => props.onLanguageChange(e.target.value as LanguageCode | 'all')}
          className="flex min-h-[44px] w-full rounded-xl border-2 border-input bg-card px-3 text-sm"
        >
          <option value="all">Any Language</option>
          <option value="hi">Hindi (हिन्दी)</option>
          <option value="mr">Marathi (मराठी)</option>
          <option value="en">English</option>
          <option value="kn">Kannada</option>
        </select>
      </div>
      <div>
        <label htmlFor="flt-radius" className="mb-1 block text-xs font-bold">
          GPS Radius: {props.radiusKm} km
        </label>
        <input
          id="flt-radius"
          type="range"
          min={5}
          max={50}
          step={5}
          value={props.radiusKm}
          onChange={(e) => props.onRadiusKmChange(Number(e.target.value))}
          className="w-full"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:col-span-2 md:col-span-4">
        <button
          type="button"
          onClick={props.onTogglePortfolio}
          aria-pressed={props.hasPortfolio}
          className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
            props.hasPortfolio ? 'border-primary bg-primary text-white' : 'bg-background'
          }`}
        >
          Has Portfolio
        </button>
        <button
          type="button"
          onClick={props.onToggleTools}
          aria-pressed={props.hasOwnTools}
          className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
            props.hasOwnTools ? 'border-primary bg-primary text-white' : 'bg-background'
          }`}
        >
          Has Own Tools
        </button>
        <button
          type="button"
          onClick={props.onToggleTransport}
          aria-pressed={props.hasOwnTransport}
          className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
            props.hasOwnTransport ? 'border-primary bg-primary text-white' : 'bg-background'
          }`}
        >
          Has Own Transport
        </button>
        <button
          type="button"
          onClick={props.onToggleSavedOnly}
          aria-pressed={props.savedOnly}
          className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
            props.savedOnly ? 'border-secondary bg-secondary text-white' : 'bg-background'
          }`}
        >
          Saved / Shortlisted ({props.savedCount})
        </button>
      </div>
    </div>
  );
}
