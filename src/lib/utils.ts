import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import {
  DEFAULT_STATE_CODE,
  WORKER_ID_ALPHABET,
  WORKER_ID_SUFFIX_LENGTH,
} from '@/constants/india-workforce';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format Indian Rupee amount with Indian comma grouping (e.g. ₹1,25,000)
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Generate a cryptographically random, human-readable Worker ID:
 * Format: `KS-<STATE CODE>-<YEAR>-<6 char alphanumeric>`
 * Example: `KS-MH-26-A7K2P9`
 */
export function generateWorkerId(stateCode = DEFAULT_STATE_CODE, year = 26): string {
  const bytes = new Uint8Array(WORKER_ID_SUFFIX_LENGTH);
  globalThis.crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < WORKER_ID_SUFFIX_LENGTH; i++) {
    const idx = (bytes[i] ?? 0) % WORKER_ID_ALPHABET.length;
    suffix += WORKER_ID_ALPHABET.charAt(idx);
  }
  const cleanState = stateCode.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'IN';
  const yy = String(year).slice(-2).padStart(2, '0');
  return `KS-${cleanState}-${yy}-${suffix}`;
}

/**
 * Calculate Haversine distance between two coordinates in kilometers.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.asin(Math.sqrt(Math.min(1, a)));
  return Math.round(R * c * 10) / 10;
}

/**
 * Mask phone numbers for public/unauthenticated previews: +91 98*** **210
 */
export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return '******';
  const last10 = digits.slice(-10);
  return `+91 ${last10.slice(0, 2)}*** **${last10.slice(-3)}`;
}

/**
 * Compute worker profile completeness (0-100) and actionable nudges.
 */
export interface CompletenessInput {
  hasPhoto: boolean;
  hasBio: boolean;
  skillsCount: number;
  hasLocation: boolean;
  hasWage: boolean;
  hasToolsOrTransport: boolean;
  portfolioCount: number;
  verificationLevel: 'level_0' | 'level_1' | 'level_2' | 'level_3';
}

export function computeProfileCompleteness(input: CompletenessInput): {
  percentage: number;
  nudges: string[];
} {
  let score = 15; // Base signup + Worker ID
  const nudges: string[] = [];

  if (input.hasPhoto) score += 10;
  else nudges.push('Add a clear profile photo (+10%)');

  if (input.hasBio) score += 10;
  else nudges.push('Add a short bio or record a voice intro (+10%)');

  if (input.skillsCount >= 3) score += 15;
  else {
    score += input.skillsCount * 4;
    nudges.push(`Add ${3 - input.skillsCount} more skill tag(s) to boost search rank`);
  }

  if (input.hasLocation) score += 10;
  else nudges.push('Set your service area & pincode (+10%)');

  if (input.hasWage) score += 10;
  else nudges.push('Add your expected daily/project rate (+10%)');

  if (input.hasToolsOrTransport) score += 10;
  else nudges.push('List tools owned or transport availability (+10%)');

  if (input.portfolioCount >= 2) score += 10;
  else {
    score += input.portfolioCount * 5;
    nudges.push(`Add ${2 - input.portfolioCount} more portfolio photo(s) to reach 90%+`);
  }

  if (input.verificationLevel === 'level_2' || input.verificationLevel === 'level_3') {
    score += 10;
  } else {
    nudges.push('Verify ID (Level 2) to unlock higher trust badge (+10%)');
  }

  return {
    percentage: Math.min(100, score),
    nudges,
  };
}
