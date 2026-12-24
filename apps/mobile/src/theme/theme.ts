import { tokens } from '@sabkuch/design-tokens';

export const mobileTheme = {
  colors: tokens.color,
  spacing: tokens.spacing,
  radius: tokens.radiusPx,
  typography: {
    fontFamily: 'Inter-Regular',
    devanagariFontFamily: 'NotoSansDevanagari-Regular',
    bodySize: tokens.typography.mobileBodySp,
    tabularNums: tokens.typography.tabularNums,
  },
} as const;

export type MobileTheme = typeof mobileTheme;
