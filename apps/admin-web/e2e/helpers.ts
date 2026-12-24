import { expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

export const EVIDENCE_ROOT = path.resolve(
  __dirname,
  '../../../docs/milestones/m7-native-evidence/playwright',
);

export const CANONICAL_NAV_LABELS = [
  'Overview',
  'Buyers',
  'Sellers & Verification',
  'Products & Catalogue',
  'Orders & Fulfilment',
  'Finance',
  'Calls & Support',
  'Reports & Analytics',
  'Risk, Access & Settings',
] as const;

export const PERMITTED_NAV_LABELS = [
  'Overview',
  'Buyers',
  'Sellers & Verification',
  'Orders & Fulfilment',
  'Finance',
  'Risk, Access & Settings',
] as const;

export const DEFERRED_NAV_LABELS = [
  'Products & Catalogue',
  'Calls & Support',
  'Reports & Analytics',
] as const;

export const VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900, drawer: false },
  { name: '1280x800', width: 1280, height: 800, drawer: false },
  { name: '1024x768', width: 1024, height: 768, drawer: false },
  { name: '768x1024', width: 768, height: 1024, drawer: true },
  { name: '375x812', width: 375, height: 812, drawer: true },
] as const;

export interface BrowserEvidence {
  consoleErrors: string[];
  pageErrors: string[];
  privateAdminRequests: string[];
}

export function attachBrowserEvidence(page: Page): BrowserEvidence {
  const evidence: BrowserEvidence = {
    consoleErrors: [],
    pageErrors: [],
    privateAdminRequests: [],
  };

  page.on('console', (message) => {
    if (message.type() === 'error') {
      evidence.consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', (error) => {
    evidence.pageErrors.push(error.message);
  });
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/admin')) {
      evidence.privateAdminRequests.push(request.url());
    }
  });

  return evidence;
}

export function writeEvidenceJson(relativePath: string, value: unknown): void {
  const fullPath = path.join(EVIDENCE_ROOT, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return {
      scrollWidth: root.scrollWidth,
      clientWidth: root.clientWidth,
    };
  });
  expect(overflow.scrollWidth, JSON.stringify(overflow)).toBeLessThanOrEqual(
    overflow.clientWidth + 1,
  );
}

export async function expectNoBrowserFaults(evidence: BrowserEvidence): Promise<void> {
  expect(evidence.pageErrors, evidence.pageErrors.join('\n')).toEqual([]);
  expect(evidence.consoleErrors, evidence.consoleErrors.join('\n')).toEqual([]);
  expect(evidence.privateAdminRequests, evidence.privateAdminRequests.join('\n')).toEqual([]);
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function parseRgb(color: string): [number, number, number] | null {
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) {
    return null;
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function contrastRatio(foreground: string, background: string): number | null {
  const fg = parseRgb(foreground);
  const bg = parseRgb(background);
  if (!fg || !bg) {
    return null;
  }
  const l1 =
    0.2126 * channelLuminance(fg[0]) +
    0.7152 * channelLuminance(fg[1]) +
    0.0722 * channelLuminance(fg[2]);
  const l2 =
    0.2126 * channelLuminance(bg[0]) +
    0.7152 * channelLuminance(bg[1]) +
    0.0722 * channelLuminance(bg[2]);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
