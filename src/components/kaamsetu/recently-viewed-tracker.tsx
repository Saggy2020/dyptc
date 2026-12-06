'use client';

import { useEffect } from 'react';

const RECENT_KEY = 'kaamsetu_recently_viewed';

export function RecentlyViewedTracker({ workerId }: { workerId: string }) {
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      const list: string[] = raw ? JSON.parse(raw) : [];
      const updated = [workerId, ...list.filter((id) => id !== workerId)].slice(0, 6);
      localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage access errors
    }
  }, [workerId]);

  return null;
}

export function getRecentlyViewedWorkerIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}
