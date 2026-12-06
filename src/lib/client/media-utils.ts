export interface ProcessedMediaFile {
  dataUrl: string;
  mediaKind: 'image' | 'video';
  width?: number;
  height?: number;
  sizeBytes: number;
  sha256: string;
  hasExif: boolean;
}

export async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Inspect first 64KB of JPEG bytes for EXIF APP1 (0xFFE1 + "Exif") marker.
 * Missing EXIF in non-camera images can indicate stock/downloaded media.
 */
export function detectJpegExifHeader(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer.slice(0, 65536));
  if (bytes.length < 12 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return false;
  }
  for (let i = 2; i < bytes.length - 8; i++) {
    if (
      bytes[i] === 0xff &&
      bytes[i + 1] === 0xe1 &&
      bytes[i + 4] === 0x45 &&
      bytes[i + 5] === 0x78 &&
      bytes[i + 6] === 0x69 &&
      bytes[i + 7] === 0x66
    ) {
      return true;
    }
  }
  return false;
}

export async function processAndCompressMedia(
  file: File,
  onProgress?: (pct: number) => void
): Promise<ProcessedMediaFile> {
  const isVideo = file.type.startsWith('video/');
  const isImage = file.type.startsWith('image/');

  if (!isImage && !isVideo) {
    throw new Error('Only image (JPG, PNG, WebP) or short video (MP4/WebM) files are allowed.');
  }
  if (isImage && file.size > 10 * 1024 * 1024) {
    throw new Error('Image exceeds 10 MB limit. Please choose a smaller photo.');
  }
  if (isVideo && file.size > 12 * 1024 * 1024) {
    throw new Error('Video exceeds 12 MB limit for low-bandwidth compatibility.');
  }

  onProgress?.(20);
  const rawBuffer = await file.arrayBuffer();
  const sha256 = await computeSha256Hex(rawBuffer);
  onProgress?.(45);

  if (isVideo) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read video file'));
      reader.readAsDataURL(file);
    });
    onProgress?.(100);
    return {
      dataUrl,
      mediaKind: 'video',
      sizeBytes: file.size,
      sha256,
      hasExif: true,
    };
  }

  const hasExif = detectJpegExifHeader(rawBuffer);

  // Compress image on offscreen canvas (max 1080px wide) to save mobile data
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid or corrupted image file.'));
      el.src = objectUrl;
    });

    onProgress?.(75);
    const maxDim = 1080;
    let targetW = img.naturalWidth || 800;
    let targetH = img.naturalHeight || 600;
    if (targetW > maxDim || targetH > maxDim) {
      const ratio = Math.min(maxDim / targetW, maxDim / targetH);
      targetW = Math.round(targetW * ratio);
      targetH = Math.round(targetH * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas compression unavailable in this browser.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    onProgress?.(100);

    return {
      dataUrl,
      mediaKind: 'image',
      width: targetW,
      height: targetH,
      sizeBytes: Math.round((dataUrl.length * 3) / 4),
      sha256,
      hasExif,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
