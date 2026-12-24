import { deriveLocalMasterKey, LocalKmsEnvelope } from './local-kms-envelope';

describe('LocalKmsEnvelope', () => {
  const kms = new LocalKmsEnvelope(deriveLocalMasterKey('local-dev-only-m8-master-key'));

  it('reuses one data key so related fields remain decryptable', async () => {
    const first = await kms.encrypt('ABCDE1234F', 'seller-1:onboarding');
    const second = await kms.encrypt(
      '22AAAAA0000A1Z5',
      'seller-1:onboarding',
      first.encryptedDataKey,
    );

    expect(second.encryptedDataKey).toBe(first.encryptedDataKey);
    await expect(kms.decrypt(first, 'seller-1:onboarding')).resolves.toBe('ABCDE1234F');
    await expect(kms.decrypt(second, 'seller-1:onboarding')).resolves.toBe('22AAAAA0000A1Z5');
  });
});
