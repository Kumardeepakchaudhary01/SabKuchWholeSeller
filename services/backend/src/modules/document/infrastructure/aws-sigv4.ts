import { createHash, createHmac } from 'node:crypto';

export interface SignedRequest {
  url: string;
  headers: Record<string, string>;
}

export function signS3Request(input: {
  method: string;
  endpoint: string;
  bucket: string;
  objectKey: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  body?: Buffer;
  contentType?: string;
  expiresInSeconds?: number;
  now?: Date;
}): SignedRequest {
  const now = input.now ?? new Date();
  const amzDate = toAmzDate(now);
  const dateStamp = amzDate.slice(0, 8);
  const host = new URL(input.endpoint).host;
  const canonicalUri = `/${input.bucket}/${encodeKey(input.objectKey)}`;
  const payloadHash = createHash('sha256')
    .update(input.body ?? Buffer.alloc(0))
    .digest('hex');

  if (input.expiresInSeconds) {
    const credential = `${input.accessKeyId}/${dateStamp}/${input.region}/s3/aws4_request`;
    const query = new URLSearchParams({
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
      'X-Amz-Credential': credential,
      'X-Amz-Date': amzDate,
      'X-Amz-Expires': String(input.expiresInSeconds),
      'X-Amz-SignedHeaders': 'host',
    });
    const canonicalQuery = [...query.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, value]) => `${encodeRfc3986(key)}=${encodeRfc3986(value)}`)
      .join('&');
    const canonicalRequest = [
      input.method,
      canonicalUri,
      canonicalQuery,
      `host:${host}\n`,
      'host',
      'UNSIGNED-PAYLOAD',
    ].join('\n');
    const signature = sign(
      input.secretAccessKey,
      dateStamp,
      input.region,
      amzDate,
      canonicalRequest,
    );
    return {
      url: `${input.endpoint.replace(/\/$/, '')}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`,
      headers: {},
    };
  }

  const headers: Record<string, string> = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  if (input.contentType) {
    headers['content-type'] = input.contentType;
  }
  const signedHeaders = Object.keys(headers).sort().join(';');
  const canonicalHeaders = Object.keys(headers)
    .sort()
    .map((key) => `${key}:${headers[key]}\n`)
    .join('');
  const canonicalRequest = [
    input.method,
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');
  const signature = sign(input.secretAccessKey, dateStamp, input.region, amzDate, canonicalRequest);
  return {
    url: `${input.endpoint.replace(/\/$/, '')}${canonicalUri}`,
    headers: {
      ...headers,
      authorization: `AWS4-HMAC-SHA256 Credential=${input.accessKeyId}/${dateStamp}/${input.region}/s3/aws4_request, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
  };
}

function sign(
  secretAccessKey: string,
  dateStamp: string,
  region: string,
  amzDate: string,
  canonicalRequest: string,
): string {
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    `${dateStamp}/${region}/s3/aws4_request`,
    createHash('sha256').update(canonicalRequest).digest('hex'),
  ].join('\n');
  const kDate = hmac(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  return createHmac('sha256', kSigning).update(stringToSign).digest('hex');
}

function hmac(key: string | Buffer, value: string): Buffer {
  return createHmac('sha256', key).update(value).digest();
}

function toAmzDate(now: Date): string {
  return now.toISOString().replace(/[:-]|\.\d{3}/g, '');
}

function encodeKey(objectKey: string): string {
  return objectKey
    .split('/')
    .map((part) => encodeRfc3986(part))
    .join('/');
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}
