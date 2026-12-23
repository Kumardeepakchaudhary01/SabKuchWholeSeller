import { createServer, type Server } from 'node:http';

import { exportJWK, generateKeyPair, SignJWT, type JWK, type KeyLike } from 'jose';

export interface TestKeySet {
  kid: string;
  privateKey: KeyLike;
  publicJwk: JWK;
}

export async function createTestKeySet(kid: string): Promise<TestKeySet> {
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const publicJwk = await exportJWK(publicKey);
  publicJwk.kid = kid;
  publicJwk.alg = 'RS256';
  publicJwk.use = 'sig';
  return { kid, privateKey, publicJwk };
}

export async function signAccessToken(input: {
  key: TestKeySet;
  issuer: string;
  clientId: string;
  sub: string;
  jti: string;
  tokenUse?: string;
  expiresInSec?: number;
  audience?: string;
  alg?: string;
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const jwt = new SignJWT({
    token_use: input.tokenUse ?? 'access',
    client_id: input.clientId,
    ...(input.audience ? { aud: input.audience } : {}),
  })
    .setProtectedHeader({ alg: input.alg ?? 'RS256', kid: input.key.kid })
    .setSubject(input.sub)
    .setIssuer(input.issuer)
    .setJti(input.jti)
    .setIssuedAt(now)
    .setExpirationTime(now + (input.expiresInSec ?? 600));
  return jwt.sign(input.key.privateKey);
}

export async function startJwksServer(keys: JWK[]): Promise<{
  uri: string;
  setKeys: (next: JWK[]) => void;
  close: () => Promise<void>;
  fail: (enabled: boolean) => void;
}> {
  let current = keys;
  let failing = false;
  const server: Server = createServer((req, res) => {
    if (failing) {
      res.statusCode = 503;
      res.end('unavailable');
      return;
    }
    if (req.url !== '/jwks.json') {
      res.statusCode = 404;
      res.end();
      return;
    }
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ keys: current }));
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('JWKS server failed to bind');
  }

  return {
    uri: `http://127.0.0.1:${address.port}/jwks.json`,
    setKeys: (next) => {
      current = next;
    },
    fail: (enabled) => {
      failing = enabled;
    },
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}
