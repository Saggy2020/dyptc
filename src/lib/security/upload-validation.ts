export const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm']);

const DEFAULT_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const DEFAULT_MAX_VIDEO_BYTES = 12 * 1024 * 1024;

/**
 * Generates an unpredictable randomized upload filename with no client-supplied path segments.
 */
export function generateSafeUploadFilename(mimeType: string): string {
  const extMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
  };
  const ext = extMap[mimeType] ?? 'bin';
  const buf = new Uint8Array(12);
  globalThis.crypto.getRandomValues(buf);
  const hex = Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
  return `ks-${Date.now()}-${hex}.${ext}`;
}

/**
 * Checks leading file magic bytes against declared image/video MIME type.
 */
export function verifyMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 12) return false;
  switch (mimeType) {
    case 'image/jpeg':
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case 'image/png':
      return (
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );
    case 'image/webp':
      return (
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    case 'video/mp4':
      return (
        bytes[4] === 0x66 &&
        bytes[5] === 0x74 &&
        bytes[6] === 0x79 &&
        bytes[7] === 0x70
      );
    case 'video/webm':
      return (
        bytes[0] === 0x1a &&
        bytes[1] === 0x45 &&
        bytes[2] === 0xdf &&
        bytes[3] === 0xa3
      );
    default:
      return false;
  }
}

/**
 * Strips EXIF APP1 (0xFFE1 - includes GPS coordinates & device metadata) and APP2..APP15 / COM markers
 * from JPEG images before public persistence or rendering.
 */
export function stripJpegExifApp1(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return bytes;
  }

  const out: number[] = [0xff, 0xd8];
  let offset = 2;

  while (offset + 1 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      for (let i = offset; i < bytes.length; i++) out.push(bytes[i]!);
      break;
    }

    const marker = bytes[offset + 1]!;
    // Start of Scan (0xDA) or EOI (0xD9): copy rest verbatim
    if (marker === 0xda || marker === 0xd9) {
      for (let i = offset; i < bytes.length; i++) out.push(bytes[i]!);
      break;
    }
    // Standalone RST / TEM markers without length
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      out.push(0xff, marker);
      offset += 2;
      continue;
    }

    if (offset + 3 >= bytes.length) break;
    const segLen = ((bytes[offset + 2]! << 8) | bytes[offset + 3]!) + 2;
    if (offset + segLen > bytes.length || segLen < 4) {
      for (let i = offset; i < bytes.length; i++) out.push(bytes[i]!);
      break;
    }

    // Strip APP1 (0xE1 EXIF/XMP/GPS) and COM (0xFE) comments; keep DQT, SOF, DHT, APP0(JFIF)
    const shouldStrip = marker === 0xe1 || marker === 0xfe;
    if (!shouldStrip) {
      for (let i = offset; i < offset + segLen; i++) out.push(bytes[i]!);
    }
    offset += segLen;
  }

  return new Uint8Array(out);
}

/**
 * Validates media URLs strictly (safe static `/images/` paths or magic-byte verified data URLs)
 * and strips JPEG EXIF/GPS metadata on upload.
 */
export function validateAndSanitizeMediaUrl(
  url: string,
  mediaKind: 'image' | 'video',
  maxBytes?: number
):
  | { ok: true; sanitizedUrl: string; randomizedFilename: string; byteLength: number }
  | { ok: false; error: string } {
  const trimmed = url.trim();
  if (/^\/(images|uploads)\/[a-zA-Z0-9._/-]+$/.test(trimmed) && !trimmed.includes('..')) {
    return {
      ok: true,
      sanitizedUrl: trimmed,
      randomizedFilename: trimmed.split('/').pop() ?? 'asset',
      byteLength: 0,
    };
  }

  const dataMatch = /^data:([a-z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(trimmed);
  if (!dataMatch) {
    return {
      ok: false,
      error: 'Media must be a verified local upload (JPG, PNG, WebP, MP4, WebM) or seeded asset path.',
    };
  }

  const mime = dataMatch[1]!.toLowerCase();
  const base64Body = dataMatch[2]!;
  const allowedSet = mediaKind === 'image' ? ALLOWED_IMAGE_MIMES : ALLOWED_VIDEO_MIMES;
  if (!allowedSet.has(mime)) {
    return {
      ok: false,
      error: `Disallowed ${mediaKind} MIME type (${mime}). Allowed: ${Array.from(allowedSet).join(', ')}.`,
    };
  }

  const limit =
    maxBytes ?? (mediaKind === 'image' ? DEFAULT_MAX_IMAGE_BYTES : DEFAULT_MAX_VIDEO_BYTES);
  const rawBuffer = Buffer.from(base64Body, 'base64');
  if (rawBuffer.byteLength === 0 || rawBuffer.byteLength > limit) {
    return {
      ok: false,
      error: `Media exceeds maximum allowed size (${Math.round(limit / 1024 / 1024)} MB).`,
    };
  }

  let bytes: Uint8Array = new Uint8Array(rawBuffer);
  if (!verifyMagicBytes(bytes, mime)) {
    return {
      ok: false,
      error: `Uploaded file content does not match declared ${mime} signature.`,
    };
  }

  if (mime === 'image/jpeg') {
    bytes = stripJpegExifApp1(bytes);
  }

  const cleanBase64 = Buffer.from(bytes).toString('base64');
  return {
    ok: true,
    sanitizedUrl: `data:${mime};base64,${cleanBase64}`,
    randomizedFilename: generateSafeUploadFilename(mime),
    byteLength: bytes.byteLength,
  };
}
