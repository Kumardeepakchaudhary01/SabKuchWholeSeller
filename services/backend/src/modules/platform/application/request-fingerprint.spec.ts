import { fingerprintRequest } from './request-fingerprint';

describe('fingerprintRequest', () => {
  it('is stable for equivalent bodies and changes when the command changes', () => {
    const left = fingerprintRequest({
      method: 'post',
      path: '/api/v1/example',
      query: { b: '2', a: '1' },
      body: { quantity: 2, skuId: 'abc' },
    });
    const right = fingerprintRequest({
      method: 'POST',
      path: '/api/v1/example',
      query: { a: '1', b: '2' },
      body: { skuId: 'abc', quantity: 2 },
    });
    const changed = fingerprintRequest({
      method: 'POST',
      path: '/api/v1/example',
      query: { a: '1', b: '2' },
      body: { skuId: 'abc', quantity: 3 },
    });
    expect(left).toBe(right);
    expect(left).not.toBe(changed);
  });
});
