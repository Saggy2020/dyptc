export const WORKER_ID_PATTERN = /^KS-[A-Z]{2}-\d{2}-[A-Z0-9]{6}$/;

/**
 * Validates whether a candidate string conforms to KAAM-SETU Worker ID format
 * (`KS-<STATE>-<YY>-<6CHAR>`).
 */
export function isValidWorkerId(workerId: string): boolean {
  return WORKER_ID_PATTERN.test(workerId.trim().toUpperCase());
}

/**
 * Builds the canonical public digital profile path for a worker ID.
 */
export function buildWorkerProfilePath(workerId: string): string {
  return `/worker/${encodeURIComponent(workerId.trim().toUpperCase())}`;
}

/**
 * Builds the full scannable QR target URL for a worker profile.
 */
export function buildWorkerQrPayload(origin: string, workerId: string): string {
  const cleanOrigin = origin.trim().replace(/\/+$/, '');
  const path = buildWorkerProfilePath(workerId);
  return cleanOrigin ? `${cleanOrigin}${path}` : path;
}

/**
 * Extracts a normalized Worker ID from a scanned QR URL or raw manual input.
 */
export function extractWorkerId(rawText: string): string {
  const trimmed = rawText.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/KS-[A-Z]{2}-\d{2}-[A-Z0-9]{6}/i);
  if (match) return match[0].toUpperCase();
  const parts = trimmed.split('/worker/');
  const tail = parts[1];
  if (tail) {
    const cleanTail = tail.split(/[?#]/)[0];
    return cleanTail ? decodeURIComponent(cleanTail).trim().toUpperCase() : '';
  }
  return trimmed.toUpperCase();
}
