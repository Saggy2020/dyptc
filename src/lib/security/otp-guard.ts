interface OtpAttemptEntry {
  failures: number;
  firstFailureAt: number;
  lockedUntil: number;
}

const MAX_FAILED_OTP_ATTEMPTS = 5;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

const globalGuard = globalThis as typeof globalThis & {
  __kaamSetuOtpAttempts?: Map<string, OtpAttemptEntry>;
};

function getAttemptStore(): Map<string, OtpAttemptEntry> {
  if (!globalGuard.__kaamSetuOtpAttempts) {
    globalGuard.__kaamSetuOtpAttempts = new Map();
  }
  return globalGuard.__kaamSetuOtpAttempts;
}

/**
 * Checks whether an OTP target (phone/email + IP) is temporarily locked due to brute-force attempts.
 */
export function isOtpLockedOut(key: string): { locked: boolean; retryAfterSec: number } {
  const store = getAttemptStore();
  const entry = store.get(key);
  if (!entry) return { locked: false, retryAfterSec: 0 };

  const now = Date.now();
  if (entry.lockedUntil > now) {
    return {
      locked: true,
      retryAfterSec: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)),
    };
  }

  if (now - entry.firstFailureAt > FAILURE_WINDOW_MS) {
    store.delete(key);
  }
  return { locked: false, retryAfterSec: 0 };
}

/**
 * Records a failed OTP verification attempt and locks out the key after 5 consecutive failures.
 */
export function recordOtpFailure(key: string): {
  locked: boolean;
  attemptsRemaining: number;
  retryAfterSec: number;
} {
  const store = getAttemptStore();
  const now = Date.now();
  const prev = store.get(key);

  if (!prev || now - prev.firstFailureAt > FAILURE_WINDOW_MS) {
    store.set(key, { failures: 1, firstFailureAt: now, lockedUntil: 0 });
    return {
      locked: false,
      attemptsRemaining: MAX_FAILED_OTP_ATTEMPTS - 1,
      retryAfterSec: 0,
    };
  }

  const failures = prev.failures + 1;
  const locked = failures >= MAX_FAILED_OTP_ATTEMPTS;
  const lockedUntil = locked ? now + LOCKOUT_DURATION_MS : 0;

  store.set(key, {
    failures,
    firstFailureAt: prev.firstFailureAt,
    lockedUntil,
  });

  return {
    locked,
    attemptsRemaining: Math.max(0, MAX_FAILED_OTP_ATTEMPTS - failures),
    retryAfterSec: locked ? Math.ceil(LOCKOUT_DURATION_MS / 1000) : 0,
  };
}

/**
 * Clears OTP failure counters after a valid verification.
 */
export function clearOtpFailures(key: string): void {
  getAttemptStore().delete(key);
}

/**
 * Resets all OTP lockout entries cleanly (used in security/unit tests).
 */
export function resetOtpGuardsForTest(): void {
  getAttemptStore().clear();
}
