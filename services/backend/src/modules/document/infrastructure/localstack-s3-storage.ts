import type { ObjectStoragePort, StoredObject } from '../domain/document.ports';
import { signS3Request } from './aws-sigv4';

export class LocalstackS3Storage implements ObjectStoragePort {
  constructor(
    private readonly config: {
      endpoint: string;
      region: string;
      accessKeyId: string;
      secretAccessKey: string;
      quarantineBucket: string;
      cleanBucket: string;
    },
  ) {}

  async createUploadUrl(input: {
    bucket: 'quarantine' | 'clean';
    objectKey: string;
    contentType: string;
    expiresInSeconds: number;
  }): Promise<string> {
    return signS3Request({
      method: 'PUT',
      endpoint: this.config.endpoint,
      bucket: this.bucketName(input.bucket),
      objectKey: input.objectKey,
      region: this.config.region,
      accessKeyId: this.config.accessKeyId,
      secretAccessKey: this.config.secretAccessKey,
      expiresInSeconds: input.expiresInSeconds,
    }).url;
  }

  async createViewUrl(input: {
    bucket: 'quarantine' | 'clean';
    objectKey: string;
    expiresInSeconds: number;
  }): Promise<string> {
    return signS3Request({
      method: 'GET',
      endpoint: this.config.endpoint,
      bucket: this.bucketName(input.bucket),
      objectKey: input.objectKey,
      region: this.config.region,
      accessKeyId: this.config.accessKeyId,
      secretAccessKey: this.config.secretAccessKey,
      expiresInSeconds: input.expiresInSeconds,
    }).url;
  }

  async headObject(
    bucket: 'quarantine' | 'clean',
    objectKey: string,
  ): Promise<StoredObject | null> {
    const response = await this.request('HEAD', bucket, objectKey);
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error('STORAGE_HEAD_FAILED');
    }
    return {
      body: Buffer.alloc(0),
      contentType: response.headers.get('content-type'),
      sizeBytes: Number(response.headers.get('content-length') ?? '0'),
    };
  }

  async getObject(bucket: 'quarantine' | 'clean', objectKey: string): Promise<StoredObject | null> {
    const response = await this.request('GET', bucket, objectKey);
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error('STORAGE_GET_FAILED');
    }
    const body = Buffer.from(await response.arrayBuffer());
    return {
      body,
      contentType: response.headers.get('content-type'),
      sizeBytes: body.length,
    };
  }

  async putObject(input: {
    bucket: 'quarantine' | 'clean';
    objectKey: string;
    body: Buffer;
    contentType: string;
  }): Promise<void> {
    const response = await this.request(
      'PUT',
      input.bucket,
      input.objectKey,
      input.body,
      input.contentType,
    );
    if (!response.ok) {
      throw new Error('STORAGE_PUT_FAILED');
    }
  }

  async copyToClean(quarantineKey: string, cleanKey: string): Promise<void> {
    const source = await this.getObject('quarantine', quarantineKey);
    if (!source) {
      throw new Error('QUARANTINE_OBJECT_MISSING');
    }
    await this.putObject({
      bucket: 'clean',
      objectKey: cleanKey,
      body: source.body,
      contentType: source.contentType ?? 'application/octet-stream',
    });
  }

  private async request(
    method: string,
    bucket: 'quarantine' | 'clean',
    objectKey: string,
    body?: Buffer,
    contentType?: string,
  ): Promise<Response> {
    const signed = signS3Request({
      method,
      endpoint: this.config.endpoint,
      bucket: this.bucketName(bucket),
      objectKey,
      region: this.config.region,
      accessKeyId: this.config.accessKeyId,
      secretAccessKey: this.config.secretAccessKey,
      ...(body ? { body } : {}),
      ...(contentType ? { contentType } : {}),
    });
    return fetch(signed.url, {
      method,
      headers: signed.headers,
      signal: AbortSignal.timeout(10_000),
      ...(body ? { body } : {}),
    });
  }

  private bucketName(bucket: 'quarantine' | 'clean'): string {
    return bucket === 'quarantine' ? this.config.quarantineBucket : this.config.cleanBucket;
  }
}
