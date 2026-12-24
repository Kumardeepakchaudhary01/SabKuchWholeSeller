import { createHash } from 'node:crypto';

export const PROVISIONAL_MAX_BYTES = 10 * 1024 * 1024;
export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;

const MAGIC: Array<{ mime: (typeof ALLOWED_MIME_TYPES)[number]; bytes: number[] }> = [
  { mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] },
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
];

const EXTENSION_MIME: Record<string, (typeof ALLOWED_MIME_TYPES)[number]> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

export interface FileValidationInput {
  originalFilename: string;
  declaredMime: string;
  declaredSizeBytes: number;
  declaredChecksumSha256: string;
  body: Buffer;
}

export interface FileValidationResult {
  mimeType: (typeof ALLOWED_MIME_TYPES)[number];
  sizeBytes: number;
  checksumSha256: string;
}

export function sanitizeOriginalFilename(filename: string): string {
  const trimmed = filename.trim();
  if (
    !trimmed ||
    trimmed.includes('..') ||
    trimmed.includes('/') ||
    trimmed.includes('\\') ||
    trimmed.includes('\0') ||
    /^[a-zA-Z]:/.test(trimmed)
  ) {
    throw new Error('UNSAFE_FILENAME');
  }
  return trimmed.slice(0, 180);
}

export function validateUploadedFile(input: FileValidationInput): FileValidationResult {
  if (input.body.length === 0 || input.declaredSizeBytes <= 0) {
    throw new Error('EMPTY_FILE');
  }
  if (
    input.body.length > PROVISIONAL_MAX_BYTES ||
    input.declaredSizeBytes > PROVISIONAL_MAX_BYTES
  ) {
    throw new Error('FILE_TOO_LARGE');
  }
  if (input.body.length !== input.declaredSizeBytes) {
    throw new Error('SIZE_MISMATCH');
  }

  const filename = sanitizeOriginalFilename(input.originalFilename);
  const extension = filename.split('.').pop()?.toLowerCase() ?? '';
  const expectedFromExtension = EXTENSION_MIME[extension];
  if (!expectedFromExtension) {
    throw new Error('DISALLOWED_EXTENSION');
  }
  if (!ALLOWED_MIME_TYPES.includes(input.declaredMime as (typeof ALLOWED_MIME_TYPES)[number])) {
    throw new Error('DISALLOWED_MIME');
  }
  if (expectedFromExtension !== input.declaredMime) {
    throw new Error('MIME_EXTENSION_MISMATCH');
  }

  const detected = detectMime(input.body);
  if (!detected || detected !== input.declaredMime) {
    throw new Error('MIME_SPOOF');
  }

  const checksumSha256 = createHash('sha256').update(input.body).digest('hex');
  if (checksumSha256 !== input.declaredChecksumSha256.toLowerCase()) {
    throw new Error('CHECKSUM_MISMATCH');
  }

  return {
    mimeType: detected,
    sizeBytes: input.body.length,
    checksumSha256,
  };
}

export function detectMime(body: Buffer): (typeof ALLOWED_MIME_TYPES)[number] | null {
  for (const candidate of MAGIC) {
    if (candidate.bytes.every((value, index) => body[index] === value)) {
      return candidate.mime;
    }
  }
  return null;
}

export function buildObjectKey(sellerId: string, uploadId: string): string {
  return `seller/${sellerId}/quarantine/${uploadId}`;
}

export function buildCleanObjectKey(sellerId: string, documentId: string): string {
  return `seller/${sellerId}/clean/${documentId}`;
}
