import { designTokenContract } from './contract';

export const tokens = {
  name: designTokenContract.name,
  version: designTokenContract.version,
  color: {
    brand: {
      950: designTokenContract.color.brand['950'],
      900: designTokenContract.color.brand['900'],
      800: designTokenContract.color.brand['800'],
    },
    action: {
      600: designTokenContract.color.action['600'],
      700: designTokenContract.color.action['700'],
    },
    accent: {
      lime: designTokenContract.color.accent.lime,
      yellow: designTokenContract.color.accent.yellow,
    },
    surface: {
      canvas: designTokenContract.color.surface.canvas,
      default: designTokenContract.color.surface.default,
      subtle: designTokenContract.color.surface.subtle,
    },
    text: {
      primary: designTokenContract.color.text.primary,
      secondary: designTokenContract.color.text.secondary,
      muted: designTokenContract.color.text.muted,
    },
    border: {
      default: designTokenContract.color.border.default,
      focus: designTokenContract.color.border.focus,
    },
    status: {
      success: designTokenContract.color.status.success,
      warning: designTokenContract.color.status.warning,
      danger: designTokenContract.color.status.danger,
      info: designTokenContract.color.status.info,
    },
  },
  spacingPx: designTokenContract.spacingPx,
  spacing: {
    4: requireSpacing(0),
    8: requireSpacing(1),
    12: requireSpacing(2),
    16: requireSpacing(3),
    20: requireSpacing(4),
    24: requireSpacing(5),
    32: requireSpacing(6),
    40: requireSpacing(7),
    48: requireSpacing(8),
  },
  radiusPx: {
    control: designTokenContract.radiusPx.control,
    card: designTokenContract.radiusPx.card,
    sheet: designTokenContract.radiusPx.sheet,
  },
  typography: {
    family: designTokenContract.typography.family,
    fallback: designTokenContract.typography.fallback,
    devanagariFallback: designTokenContract.typography.devanagariFallback,
    mobileBodySp: designTokenContract.typography.mobileBodySp,
    webBodyPx: designTokenContract.typography.webBodyPx,
    fontStack: `${designTokenContract.typography.family}, ${designTokenContract.typography.devanagariFallback}, ${designTokenContract.typography.fallback}`,
    tabularNums: 'tabular-nums' as const,
  },
} as const;

export type DesignTokens = typeof tokens;

function requireSpacing(index: number): number {
  const value = designTokenContract.spacingPx[index];
  if (value === undefined) {
    throw new Error(`Missing contract spacing at index ${index}`);
  }
  return value;
}

export function spacingAt(index: number): number {
  const value = tokens.spacingPx[index];
  if (value === undefined) {
    throw new Error(`Unknown spacing index: ${index}`);
  }
  return value;
}
