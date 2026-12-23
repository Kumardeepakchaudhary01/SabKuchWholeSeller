import { createTestKeySet, signAccessToken, startJwksServer } from '../../../test/auth-test-keys';
import { RemoteJwksProvider, StaticJwksProvider } from '../infrastructure/jwks.providers';
import { JwtVerifier } from './jwt-verifier.service';

const issuer = 'https://auth.local.sabkuch.invalid';
const mobileClientId = 'sabkuch-local-mobile';
const adminClientId = 'sabkuch-local-admin';

describe('JwtVerifier', () => {
  it('accepts a valid access token', async () => {
    const key = await createTestKeySet('kid-1');
    const verifier = new JwtVerifier(new StaticJwksProvider({ keys: [key.publicJwk] }), {
      issuer,
      mobileClientId,
      adminClientId,
      clockToleranceSec: 5,
    });
    const token = await signAccessToken({
      key,
      issuer,
      clientId: mobileClientId,
      sub: 'sub-1',
      jti: 'jti-1',
    });

    await expect(verifier.verifyAccessToken(token)).resolves.toEqual(
      expect.objectContaining({ sub: 'sub-1', tokenUse: 'access', identityKind: 'MOBILE' }),
    );
  });

  it('rejects expired, wrong issuer, wrong client, ID tokens and malformed tokens', async () => {
    const key = await createTestKeySet('kid-1');
    const verifier = new JwtVerifier(new StaticJwksProvider({ keys: [key.publicJwk] }), {
      issuer,
      mobileClientId,
      adminClientId,
      clockToleranceSec: 0,
    });

    const expired = await signAccessToken({
      key,
      issuer,
      clientId: mobileClientId,
      sub: 'sub-1',
      jti: 'jti-exp',
      expiresInSec: -10,
    });
    await expect(verifier.verifyAccessToken(expired)).rejects.toMatchObject({
      code: 'AUTH.TOKEN_INVALID',
    });

    const wrongIssuer = await signAccessToken({
      key,
      issuer: 'https://evil.example.invalid',
      clientId: mobileClientId,
      sub: 'sub-1',
      jti: 'jti-iss',
    });
    await expect(verifier.verifyAccessToken(wrongIssuer)).rejects.toMatchObject({
      code: 'AUTH.TOKEN_INVALID',
    });

    const wrongClient = await signAccessToken({
      key,
      issuer,
      clientId: 'other-client',
      sub: 'sub-1',
      jti: 'jti-client',
    });
    await expect(verifier.verifyAccessToken(wrongClient)).rejects.toMatchObject({
      code: 'AUTH.TOKEN_INVALID',
    });

    const idToken = await signAccessToken({
      key,
      issuer,
      clientId: mobileClientId,
      sub: 'sub-1',
      jti: 'jti-id',
      tokenUse: 'id',
      audience: mobileClientId,
    });
    await expect(verifier.verifyAccessToken(idToken)).rejects.toMatchObject({
      code: 'AUTH.TOKEN_INVALID',
    });

    await expect(verifier.verifyAccessToken('not-a-jwt')).rejects.toMatchObject({
      code: 'AUTH.TOKEN_INVALID',
    });
  });

  it('rejects an invalid signature and unknown kid', async () => {
    const trusted = await createTestKeySet('kid-1');
    const other = await createTestKeySet('kid-2');
    const verifier = new JwtVerifier(new StaticJwksProvider({ keys: [trusted.publicJwk] }), {
      issuer,
      mobileClientId,
      adminClientId,
      clockToleranceSec: 5,
    });

    const forged = await signAccessToken({
      key: { ...other, kid: 'kid-1' },
      issuer,
      clientId: mobileClientId,
      sub: 'sub-1',
      jti: 'jti-sig',
    });
    await expect(verifier.verifyAccessToken(forged)).rejects.toMatchObject({
      code: 'AUTH.TOKEN_INVALID',
    });

    const unknownKid = await signAccessToken({
      key: other,
      issuer,
      clientId: mobileClientId,
      sub: 'sub-1',
      jti: 'jti-kid',
    });
    await expect(verifier.verifyAccessToken(unknownKid)).rejects.toMatchObject({
      code: 'AUTH.TOKEN_INVALID',
    });
  });

  it('fails closed when JWKS is unavailable and accepts a rotated key after refresh', async () => {
    const first = await createTestKeySet('kid-a');
    const second = await createTestKeySet('kid-b');
    const server = await startJwksServer([first.publicJwk]);
    const provider = new RemoteJwksProvider(server.uri, 50, 10, 1000);
    const verifier = new JwtVerifier(provider, {
      issuer,
      mobileClientId,
      adminClientId,
      clockToleranceSec: 5,
    });

    const firstToken = await signAccessToken({
      key: first,
      issuer,
      clientId: mobileClientId,
      sub: 'sub-1',
      jti: 'jti-a',
    });
    await expect(verifier.verifyAccessToken(firstToken)).resolves.toMatchObject({ sub: 'sub-1' });

    const secondToken = await signAccessToken({
      key: second,
      issuer,
      clientId: mobileClientId,
      sub: 'sub-1',
      jti: 'jti-b',
    });
    await expect(verifier.verifyAccessToken(secondToken)).rejects.toMatchObject({
      code: 'AUTH.TOKEN_INVALID',
    });

    server.setKeys([first.publicJwk, second.publicJwk]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    await expect(verifier.verifyAccessToken(secondToken)).resolves.toMatchObject({ sub: 'sub-1' });

    server.fail(true);
    const unavailable = new JwtVerifier(new RemoteJwksProvider(server.uri, 1, 1, 200), {
      issuer,
      mobileClientId,
      adminClientId,
      clockToleranceSec: 5,
    });
    await expect(unavailable.verifyAccessToken(firstToken)).rejects.toMatchObject({
      code: 'AUTH.TOKEN_INVALID',
    });

    await server.close();
  });

  it('rejects unsigned tokens', async () => {
    const key = await createTestKeySet('kid-1');
    const verifier = new JwtVerifier(new StaticJwksProvider({ keys: [key.publicJwk] }), {
      issuer,
      mobileClientId,
      adminClientId,
      clockToleranceSec: 5,
    });
    const header = Buffer.from(JSON.stringify({ alg: 'none', kid: 'kid-1' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: 'sub-1',
        iss: issuer,
        token_use: 'access',
        client_id: mobileClientId,
        exp: Math.floor(Date.now() / 1000) + 600,
      }),
    ).toString('base64url');
    await expect(verifier.verifyAccessToken(`${header}.${payload}.`)).rejects.toMatchObject({
      code: 'AUTH.TOKEN_INVALID',
    });
  });
});
