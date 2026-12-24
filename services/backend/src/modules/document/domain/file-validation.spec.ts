import { createHash } from 'node:crypto';

import { buildObjectKey, sanitizeOriginalFilename, validateUploadedFile } from './file-validation';

const pdf = Buffer.from('%PDF-1.4 fixture');

function checksum(body: Buffer): string {
  return createHash('sha256').update(body).digest('hex');
}

describe('file validation', () => {
  it('accepts a PDF whose magic bytes, MIME and extension agree', () => {
    const result = validateUploadedFile({
      originalFilename: 'gst-certificate.pdf',
      declaredMime: 'application/pdf',
      declaredSizeBytes: pdf.length,
      declaredChecksumSha256: checksum(pdf),
      body: pdf,
    });
    expect(result.mimeType).toBe('application/pdf');
  });

  it('rejects MIME spoofing and unsafe filenames', () => {
    const spoof = Buffer.from('MZ executable');
    expect(() =>
      validateUploadedFile({
        originalFilename: 'gst-certificate.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: spoof.length,
        declaredChecksumSha256: checksum(spoof),
        body: spoof,
      }),
    ).toThrow(/MIME_SPOOF|DISALLOWED/);

    expect(() => sanitizeOriginalFilename('../secret.pdf')).toThrow('UNSAFE_FILENAME');
    expect(() => sanitizeOriginalFilename('C:\\temp\\file.pdf')).toThrow('UNSAFE_FILENAME');
  });

  it('rejects empty, oversized, and disallowed-extension files', () => {
    expect(() =>
      validateUploadedFile({
        originalFilename: 'empty.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: 0,
        declaredChecksumSha256: checksum(Buffer.alloc(0)),
        body: Buffer.alloc(0),
      }),
    ).toThrow('EMPTY_FILE');

    const oversized = Buffer.alloc(10 * 1024 * 1024 + 1, 0x25);
    oversized.write('%PDF');
    expect(() =>
      validateUploadedFile({
        originalFilename: 'huge.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: oversized.length,
        declaredChecksumSha256: checksum(oversized),
        body: oversized,
      }),
    ).toThrow('FILE_TOO_LARGE');

    expect(() =>
      validateUploadedFile({
        originalFilename: 'payload.exe',
        declaredMime: 'application/pdf',
        declaredSizeBytes: pdf.length,
        declaredChecksumSha256: checksum(pdf),
        body: pdf,
      }),
    ).toThrow('DISALLOWED_EXTENSION');
  });

  it('rejects a checksum that does not match the stored bytes', () => {
    expect(() =>
      validateUploadedFile({
        originalFilename: 'gst-certificate.pdf',
        declaredMime: 'application/pdf',
        declaredSizeBytes: pdf.length,
        declaredChecksumSha256: checksum(Buffer.from('%PDF-1.4 other')),
        body: pdf,
      }),
    ).toThrow('CHECKSUM_MISMATCH');
  });

  it('builds server-side object keys without using the original filename', () => {
    expect(buildObjectKey('seller-1', 'upload-1')).toBe('seller/seller-1/quarantine/upload-1');
  });
});
