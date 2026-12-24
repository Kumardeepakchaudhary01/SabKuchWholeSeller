import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

import type { EnvelopeCiphertext, KmsEnvelopePort } from '../domain/document.ports';

export class LocalKmsEnvelope implements KmsEnvelopePort {
  constructor(private readonly masterKey: Buffer) {
    if (masterKey.length !== 32) {
      throw new Error('Local KMS master key must be 32 bytes.');
    }
  }

  async encrypt(
    plaintext: string,
    aad: string,
    encryptedDataKey?: string | null,
  ): Promise<EnvelopeCiphertext> {
    const dataKey = encryptedDataKey ? this.unwrapDataKey(encryptedDataKey) : randomBytes(32);
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', dataKey, nonce);
    cipher.setAAD(Buffer.from(aad, 'utf8'));
    const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    const wrapped = encryptedDataKey ?? this.wrapDataKey(dataKey);
    return {
      ciphertext: ciphertext.toString('base64'),
      nonce: nonce.toString('base64'),
      tag: tag.toString('base64'),
      encryptedDataKey: wrapped,
      kmsKeyRef: 'local-simulated-kms',
    };
  }

  async decrypt(payload: EnvelopeCiphertext, aad: string): Promise<string> {
    const dataKey = this.unwrapDataKey(payload.encryptedDataKey);
    const decipher = createDecipheriv('aes-256-gcm', dataKey, Buffer.from(payload.nonce, 'base64'));
    decipher.setAAD(Buffer.from(aad, 'utf8'));
    decipher.setAuthTag(Buffer.from(payload.tag, 'base64'));
    return Buffer.concat([
      decipher.update(Buffer.from(payload.ciphertext, 'base64')),
      decipher.final(),
    ]).toString('utf8');
  }

  private wrapDataKey(dataKey: Buffer): string {
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.masterKey, nonce);
    const wrapped = Buffer.concat([cipher.update(dataKey), cipher.final()]);
    return Buffer.concat([nonce, cipher.getAuthTag(), wrapped]).toString('base64');
  }

  private unwrapDataKey(payload: string): Buffer {
    const raw = Buffer.from(payload, 'base64');
    const nonce = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const wrapped = raw.subarray(28);
    const decipher = createDecipheriv('aes-256-gcm', this.masterKey, nonce);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(wrapped), decipher.final()]);
  }
}

export function deriveLocalMasterKey(secret: string): Buffer {
  return createHash('sha256').update(secret, 'utf8').digest();
}
