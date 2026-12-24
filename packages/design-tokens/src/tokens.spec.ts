import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { cssVariableDeclaration, cssVariables } from './css';
import { designTokenContract } from './contract';
import { MISSING_CONTRACT_TOKENS } from './missing';
import { tokens } from './tokens';

const canonicalContractPath = resolve(__dirname, '../../../contracts/design-tokens.json');

describe('design tokens', () => {
  const canonical = JSON.parse(
    readFileSync(canonicalContractPath, 'utf8'),
  ) as typeof designTokenContract;

  it('keeps the package contract identical to contracts/design-tokens.json', () => {
    expect(designTokenContract).toEqual(canonical);
  });

  it('exports brand, action, surface, text, border and status colors from the contract', () => {
    expect(tokens.color.brand[950]).toBe(canonical.color.brand['950']);
    expect(tokens.color.brand[900]).toBe(canonical.color.brand['900']);
    expect(tokens.color.brand[800]).toBe(canonical.color.brand['800']);
    expect(tokens.color.action[600]).toBe(canonical.color.action['600']);
    expect(tokens.color.action[700]).toBe(canonical.color.action['700']);
    expect(tokens.color.accent.lime).toBe(canonical.color.accent.lime);
    expect(tokens.color.accent.yellow).toBe(canonical.color.accent.yellow);
    expect(tokens.color.surface.canvas).toBe(canonical.color.surface.canvas);
    expect(tokens.color.surface.default).toBe(canonical.color.surface.default);
    expect(tokens.color.surface.subtle).toBe(canonical.color.surface.subtle);
    expect(tokens.color.text.primary).toBe(canonical.color.text.primary);
    expect(tokens.color.text.secondary).toBe(canonical.color.text.secondary);
    expect(tokens.color.text.muted).toBe(canonical.color.text.muted);
    expect(tokens.color.border.default).toBe(canonical.color.border.default);
    expect(tokens.color.border.focus).toBe(canonical.color.border.focus);
    expect(tokens.color.status.success).toBe(canonical.color.status.success);
    expect(tokens.color.status.warning).toBe(canonical.color.status.warning);
    expect(tokens.color.status.danger).toBe(canonical.color.status.danger);
    expect(tokens.color.status.info).toBe(canonical.color.status.info);
  });

  it('exports spacing, radius and typography from the contract', () => {
    expect(tokens.spacingPx).toEqual(canonical.spacingPx);
    expect(tokens.spacing[4]).toBe(4);
    expect(tokens.spacing[48]).toBe(48);
    expect(tokens.radiusPx).toEqual(canonical.radiusPx);
    expect(tokens.typography.family).toBe('Inter');
    expect(tokens.typography.devanagariFallback).toBe('Noto Sans Devanagari');
    expect(tokens.typography.mobileBodySp).toBe(canonical.typography.mobileBodySp);
    expect(tokens.typography.webBodyPx).toBe(canonical.typography.webBodyPx);
    expect(tokens.typography.fontStack).toContain('Noto Sans Devanagari');
  });

  it('records contract gaps instead of inventing replacement token values', () => {
    expect(MISSING_CONTRACT_TOKENS.map((item) => item.id)).toEqual([
      'elevation',
      'iconSizes',
      'layoutBreakpoints',
      'typographyScale',
      'minTouchTarget',
    ]);
    expect(canonical).not.toHaveProperty('elevation');
    expect(canonical).not.toHaveProperty('iconSizes');
    expect(canonical).not.toHaveProperty('breakpoints');
  });

  it('produces deterministic CSS custom properties from the shared tokens', () => {
    expect(cssVariables['--sk-color-brand-950']).toBe(tokens.color.brand[950]);
    expect(cssVariables['--sk-space-16']).toBe('16px');
    expect(cssVariableDeclaration()).toMatchSnapshot();
  });

  it('matches the exported token snapshot', () => {
    expect(tokens).toMatchSnapshot();
  });

  it('keeps adopted palette pairs above WCAG AA contrast thresholds', () => {
    expect(
      contrastRatio(tokens.color.text.primary, tokens.color.surface.default),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(tokens.color.text.primary, tokens.color.surface.canvas),
    ).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FFFFFF', tokens.color.brand[950])).toBeGreaterThanOrEqual(4.5);
    expect(
      contrastRatio(tokens.color.text.primary, tokens.color.accent.yellow),
    ).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.color.accent.yellow, tokens.color.surface.default)).toBeLessThan(3);
    expect(contrastRatio(tokens.color.accent.lime, tokens.color.surface.default)).toBeLessThan(3);
  });
});

function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

function relativeLuminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) => {
    const scaled = channel / 255;
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0);
}
