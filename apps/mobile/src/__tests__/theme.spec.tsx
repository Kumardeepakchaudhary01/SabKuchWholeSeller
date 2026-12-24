import { tokens } from '@sabkuch/design-tokens';

import { mobileTheme } from '../theme/theme';

describe('mobile theme', () => {
  it('consumes the shared design-token package', () => {
    expect(mobileTheme.colors.brand[950]).toBe(tokens.color.brand[950]);
    expect(mobileTheme.colors.action[600]).toBe(tokens.color.action[600]);
    expect(mobileTheme.spacing[16]).toBe(tokens.spacing[16]);
    expect(mobileTheme.typography.bodySize).toBe(tokens.typography.mobileBodySp);
    expect(mobileTheme.typography.fontFamily).toBe('Inter-Regular');
    expect(mobileTheme.typography.devanagariFontFamily).toBe('NotoSansDevanagari-Regular');
    expect(tokens.typography.family).toBe('Inter');
    expect(tokens.typography.devanagariFallback).toBe('Noto Sans Devanagari');
  });
});
