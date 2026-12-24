export interface StoredObject {
  body: Buffer;
  contentType: string | null;
  sizeBytes: number;
}

export interface ObjectStoragePort {
  createUploadUrl(input: {
    bucket: 'quarantine' | 'clean';
    objectKey: string;
    contentType: string;
    expiresInSeconds: number;
  }): Promise<string>;
  createViewUrl(input: {
    bucket: 'quarantine' | 'clean';
    objectKey: string;
    expiresInSeconds: number;
  }): Promise<string>;
  headObject(bucket: 'quarantine' | 'clean', objectKey: string): Promise<StoredObject | null>;
  getObject(bucket: 'quarantine' | 'clean', objectKey: string): Promise<StoredObject | null>;
  putObject(input: {
    bucket: 'quarantine' | 'clean';
    objectKey: string;
    body: Buffer;
    contentType: string;
  }): Promise<void>;
  copyToClean(quarantineKey: string, cleanKey: string): Promise<void>;
}

export interface EnvelopeCiphertext {
  ciphertext: string;
  nonce: string;
  tag: string;
  encryptedDataKey: string;
  kmsKeyRef: string;
}

export interface KmsEnvelopePort {
  encrypt(
    plaintext: string,
    aad: string,
    encryptedDataKey?: string | null,
  ): Promise<EnvelopeCiphertext>;
  decrypt(payload: EnvelopeCiphertext, aad: string): Promise<string>;
}

export type ScanVerdict = 'CLEAN' | 'REJECTED' | 'FAILED';

export interface MalwareScannerPort {
  scan(input: { objectKey: string; body: Buffer; checksumSha256: string }): Promise<{
    verdict: ScanVerdict;
    engine: string;
  }>;
}

export const OBJECT_STORAGE = Symbol('OBJECT_STORAGE');
export const KMS_ENVELOPE = Symbol('KMS_ENVELOPE');
export const MALWARE_SCANNER = Symbol('MALWARE_SCANNER');
