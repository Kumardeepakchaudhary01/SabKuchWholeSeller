import type { ObjectStoragePort, StoredObject } from '../domain/document.ports';

interface MemoryObject {
  body: Buffer;
  contentType: string;
}

export class MemoryObjectStorage implements ObjectStoragePort {
  private readonly objects = new Map<string, MemoryObject>();

  async createUploadUrl(input: {
    bucket: 'quarantine' | 'clean';
    objectKey: string;
    contentType: string;
    expiresInSeconds: number;
  }): Promise<string> {
    const expiresAt = Date.now() + input.expiresInSeconds * 1000;
    return `memory://${input.bucket}/${input.objectKey}?expires=${expiresAt}&contentType=${encodeURIComponent(input.contentType)}`;
  }

  async createViewUrl(input: {
    bucket: 'quarantine' | 'clean';
    objectKey: string;
    expiresInSeconds: number;
  }): Promise<string> {
    const expiresAt = Date.now() + input.expiresInSeconds * 1000;
    return `memory://${input.bucket}/${input.objectKey}?expires=${expiresAt}&mode=view`;
  }

  async headObject(
    bucket: 'quarantine' | 'clean',
    objectKey: string,
  ): Promise<StoredObject | null> {
    return this.getObject(bucket, objectKey);
  }

  async getObject(bucket: 'quarantine' | 'clean', objectKey: string): Promise<StoredObject | null> {
    const stored = this.objects.get(this.key(bucket, objectKey));
    if (!stored) {
      return null;
    }
    return {
      body: Buffer.from(stored.body),
      contentType: stored.contentType,
      sizeBytes: stored.body.length,
    };
  }

  async putObject(input: {
    bucket: 'quarantine' | 'clean';
    objectKey: string;
    body: Buffer;
    contentType: string;
  }): Promise<void> {
    this.objects.set(this.key(input.bucket, input.objectKey), {
      body: Buffer.from(input.body),
      contentType: input.contentType,
    });
  }

  async copyToClean(quarantineKey: string, cleanKey: string): Promise<void> {
    const source = this.objects.get(this.key('quarantine', quarantineKey));
    if (!source) {
      throw new Error('QUARANTINE_OBJECT_MISSING');
    }
    this.objects.set(this.key('clean', cleanKey), {
      body: Buffer.from(source.body),
      contentType: source.contentType,
    });
  }

  private key(bucket: 'quarantine' | 'clean', objectKey: string): string {
    return `${bucket}:${objectKey}`;
  }
}
