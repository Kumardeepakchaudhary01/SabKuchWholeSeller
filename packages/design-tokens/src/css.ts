import { tokens } from './tokens';

export const cssVariables: Record<string, string> = {
  '--sk-color-brand-950': tokens.color.brand[950],
  '--sk-color-brand-900': tokens.color.brand[900],
  '--sk-color-brand-800': tokens.color.brand[800],
  '--sk-color-action-600': tokens.color.action[600],
  '--sk-color-action-700': tokens.color.action[700],
  '--sk-color-accent-lime': tokens.color.accent.lime,
  '--sk-color-accent-yellow': tokens.color.accent.yellow,
  '--sk-color-surface-canvas': tokens.color.surface.canvas,
  '--sk-color-surface-default': tokens.color.surface.default,
  '--sk-color-surface-subtle': tokens.color.surface.subtle,
  '--sk-color-text-primary': tokens.color.text.primary,
  '--sk-color-text-secondary': tokens.color.text.secondary,
  '--sk-color-text-muted': tokens.color.text.muted,
  '--sk-color-border-default': tokens.color.border.default,
  '--sk-color-border-focus': tokens.color.border.focus,
  '--sk-color-status-success': tokens.color.status.success,
  '--sk-color-status-warning': tokens.color.status.warning,
  '--sk-color-status-danger': tokens.color.status.danger,
  '--sk-color-status-info': tokens.color.status.info,
  '--sk-space-4': `${tokens.spacing[4]}px`,
  '--sk-space-8': `${tokens.spacing[8]}px`,
  '--sk-space-12': `${tokens.spacing[12]}px`,
  '--sk-space-16': `${tokens.spacing[16]}px`,
  '--sk-space-20': `${tokens.spacing[20]}px`,
  '--sk-space-24': `${tokens.spacing[24]}px`,
  '--sk-space-32': `${tokens.spacing[32]}px`,
  '--sk-space-40': `${tokens.spacing[40]}px`,
  '--sk-space-48': `${tokens.spacing[48]}px`,
  '--sk-radius-control': `${tokens.radiusPx.control}px`,
  '--sk-radius-card': `${tokens.radiusPx.card}px`,
  '--sk-radius-sheet': `${tokens.radiusPx.sheet}px`,
  '--sk-font-family': tokens.typography.fontStack,
  '--sk-font-size-body': `${tokens.typography.webBodyPx}px`,
};

export function cssVariableDeclaration(): string {
  return Object.entries(cssVariables)
    .map(([name, value]) => `${name}: ${value};`)
    .join(' ');
}
