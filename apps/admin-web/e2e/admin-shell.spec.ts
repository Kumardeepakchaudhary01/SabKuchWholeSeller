import { expect, test } from '@playwright/test';
import path from 'node:path';

import {
  CANONICAL_NAV_LABELS,
  DEFERRED_NAV_LABELS,
  EVIDENCE_ROOT,
  PERMITTED_NAV_LABELS,
  VIEWPORTS,
  attachBrowserEvidence,
  contrastRatio,
  expectNoBrowserFaults,
  expectNoHorizontalOverflow,
  writeEvidenceJson,
} from './helpers';

test.describe('M7 Admin shell Playwright E2E', () => {
  test('launches the Admin application and renders the shell', async ({ page }) => {
    const evidence = attachBrowserEvidence(page);
    const response = await page.goto('/');
    expect(response?.ok()).toBeTruthy();
    await expect(page).toHaveTitle(/SabKuch Admin/);
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
    await expect(
      page.getByText('DEVELOPMENT FIXTURE — not production authentication'),
    ).toBeVisible();
    await expect(page.getByText('थोक खरीद — Hindi shaping sample')).toBeVisible();
    await expect(page.getByText(/GMV|Net profit|fake trust/i)).toHaveCount(0);
    await page.screenshot({
      path: path.join(EVIDENCE_ROOT, 'screenshots', 'launch-1440.png'),
      fullPage: true,
    });
    await expectNoBrowserFaults(evidence);
    writeEvidenceJson('console/launch.json', evidence);
  });

  test('renders all nine canonical navigation entries', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const sidebar = page.locator('#admin-sidebar');
    for (const label of PERMITTED_NAV_LABELS) {
      await expect(sidebar.getByRole('button', { name: label })).toBeVisible();
    }
    for (const label of DEFERRED_NAV_LABELS) {
      await expect(sidebar.locator('.sk-nav-disabled', { hasText: label })).toBeVisible();
      await expect(sidebar.locator('.sk-nav-disabled', { hasText: label })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    }
    expect(CANONICAL_NAV_LABELS).toHaveLength(9);
    const renderedLabels = (await sidebar.locator('li').allInnerTexts()).map((text) => text.trim());
    expect([...renderedLabels].sort()).toEqual([...CANONICAL_NAV_LABELS].sort());
  });

  test('updates navigation, active state, heading and breadcrumbs', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Buyers' }).click();
    await expect(page.getByRole('heading', { name: 'Buyers' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Buyers' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.getByRole('button', { name: 'Overview' })).not.toHaveAttribute(
      'aria-current',
      'page',
    );
    const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(crumbs.getByRole('link', { name: 'Admin' })).toBeVisible();
    await expect(crumbs.getByText('Buyers')).toBeVisible();
  });

  test('exposes landmarks, skip navigation and empty-state copy', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('aside#admin-sidebar')).toBeVisible();
    await expect(page.locator('header.sk-admin-header')).toBeVisible();
    await expect(page.locator('main#admin-main')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveAttribute(
      'href',
      '#admin-main',
    );
    await expect(
      page.getByRole('heading', { name: 'Module not available in this milestone' }),
    ).toBeVisible();
  });

  test('supports keyboard skip navigation, tab order and visible focus', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    const skipOutline = await skip.evaluate((element) => {
      const style = window.getComputedStyle(element);
      return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
    });
    expect(skipOutline.outlineStyle).not.toBe('none');
    expect(Number.parseFloat(skipOutline.outlineWidth)).toBeGreaterThan(0);
    await page.keyboard.press('Enter');
    await expect(page.locator('#admin-main')).toBeFocused();

    await page.goto('/');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Overview' })).toBeFocused();
    const navOutline = await page.getByRole('button', { name: 'Overview' }).evaluate((element) => {
      const style = window.getComputedStyle(element);
      return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
    });
    expect(navOutline.outlineStyle).not.toBe('none');
    expect(Number.parseFloat(navOutline.outlineWidth)).toBeGreaterThan(0);
  });

  test('renders loading, empty and error primitives on the fixture preview', async ({ page }) => {
    const evidence = attachBrowserEvidence(page);
    await page.goto('/shell-states');
    await expect(
      page.getByText('DEVELOPMENT FIXTURE — shell primitive preview, not operational data'),
    ).toBeVisible();
    await expect(page.getByRole('status', { name: 'Loading overview' })).toBeVisible();
    await expect(page.getByRole('status', { name: 'Loading content' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'No queue items' })).toBeVisible();
    await expect(page.getByRole('alert', { name: 'Unable to load this page' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Unable to load this page' })).toBeVisible();
    await page.screenshot({
      path: path.join(EVIDENCE_ROOT, 'screenshots', 'shell-states.png'),
      fullPage: true,
    });
    await expectNoBrowserFaults(evidence);
  });

  test('does not expose tokens or call private Admin APIs from the browser', async ({ page }) => {
    const evidence = attachBrowserEvidence(page);
    await page.goto('/');
    const storage = await page.evaluate(() => ({
      local: { ...window.localStorage },
      session: { ...window.sessionStorage },
      cookie: document.cookie,
    }));
    expect(JSON.stringify(storage)).not.toMatch(/access[_-]?token|refresh[_-]?token|Bearer /i);
    const html = await page.content();
    expect(html).not.toContain('/api/v1/admin');
    await expectNoBrowserFaults(evidence);
    writeEvidenceJson('security/browser-boundary.json', { storage, evidence });
  });

  test('checks selected token contrast pairs without claiming full WCAG conformance', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const pairs = await page.evaluate(() => {
      const body = window.getComputedStyle(document.body);
      const sidebar = window.getComputedStyle(document.querySelector('#admin-sidebar')!);
      const active = window.getComputedStyle(
        document.querySelector('#admin-sidebar button[aria-current="page"]')!,
      );
      return {
        body: { color: body.color, background: body.backgroundColor },
        sidebar: { color: sidebar.color, background: sidebar.backgroundColor },
        active: { color: active.color, background: active.backgroundColor },
      };
    });
    const results = {
      body: contrastRatio(pairs.body.color, pairs.body.background),
      sidebar: contrastRatio(pairs.sidebar.color, pairs.sidebar.background),
      active: contrastRatio(pairs.active.color, pairs.active.background),
    };
    writeEvidenceJson('accessibility/contrast-samples.json', { pairs, results });
    expect(results.body ?? 0).toBeGreaterThanOrEqual(4.5);
    expect(results.sidebar ?? 0).toBeGreaterThanOrEqual(4.5);
    expect(results.active ?? 0).toBeGreaterThanOrEqual(4.5);
  });

  for (const viewport of VIEWPORTS) {
    test(`keeps the shell usable at ${viewport.name}`, async ({ page }) => {
      const evidence = attachBrowserEvidence(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
      await expectNoHorizontalOverflow(page);

      if (viewport.drawer) {
        await expect(page.getByRole('button', { name: 'Show navigation' })).toBeVisible();
        await expect
          .poll(async () =>
            page.locator('#admin-sidebar').evaluate((element) => element.hasAttribute('inert')),
          )
          .toBe(true);
        await page.getByRole('button', { name: 'Show navigation' }).click();
        await expect(page.getByRole('button', { name: 'Hide navigation' })).toHaveAttribute(
          'aria-expanded',
          'true',
        );
        await expect
          .poll(async () =>
            page.locator('#admin-sidebar').evaluate((element) => element.hasAttribute('inert')),
          )
          .toBe(false);
        await expect(page.getByRole('button', { name: 'Close navigation' })).toBeVisible();
        await page.screenshot({
          path: path.join(EVIDENCE_ROOT, 'screenshots', `${viewport.name}-drawer-open.png`),
          fullPage: true,
        });
        await page.keyboard.press('Escape');
        await expect(page.getByRole('button', { name: 'Show navigation' })).toHaveAttribute(
          'aria-expanded',
          'false',
        );
        await expect(page.getByRole('button', { name: 'Show navigation' })).toBeFocused();

        await page.getByRole('button', { name: 'Show navigation' }).click();
        await expect(page.getByRole('button', { name: 'Close navigation' })).toBeFocused();
        await page.getByRole('button', { name: 'Close navigation' }).click();
        await expect(page.getByRole('button', { name: 'Show navigation' })).toHaveAttribute(
          'aria-expanded',
          'false',
        );
        await expect
          .poll(async () =>
            page.locator('#admin-sidebar').evaluate((element) => element.hasAttribute('inert')),
          )
          .toBe(true);
        await expect(page.getByRole('button', { name: 'Show navigation' })).toBeFocused();
      } else {
        await expect(page.locator('#admin-sidebar')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Overview' })).toBeVisible();
        await page.screenshot({
          path: path.join(EVIDENCE_ROOT, 'screenshots', `${viewport.name}.png`),
          fullPage: true,
        });
      }

      await expectNoHorizontalOverflow(page);
      await expectNoBrowserFaults(evidence);
      writeEvidenceJson(`console/${viewport.name}.json`, evidence);
    });
  }
});
