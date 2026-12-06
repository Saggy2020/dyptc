interface Bucket {
  count: number;
  resetAt: number;
}

declare global {
  var __kaamsetuRateLimits: Map<string, Bucket> | undefined;
}

const getStore = () => {
  if (!globalThis.__kaamsetuRateLimits) {
    globalThis.__kaamsetuRateLimits = new Map<string, Bucket>();
  }
  return globalThis.__kaamsetuRateLimits;
};

/**
 * Simple sliding-window rate limiter to protect reviews, reports, and OTP/AI routes.
 */
export function checkRateLimit(
  key: string,
  maxRequests = 10,
  windowMs = 60_000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const store = getStore();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1 };
  }

  if (existing.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  existing.count += 1;
  return { allowed: true, remaining: maxRequests - existing.count };
}
