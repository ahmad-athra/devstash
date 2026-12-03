#!/usr/bin/env node
// UI check: signs in, visits pages at several viewport sizes (optionally opening the item drawer),
// saves screenshots and flags common layout / UX problems.
//
// Usage:   pnpm ui:check [--pages dashboard,items/snippets] [--viewports mobile,tablet,desktop] [--no-drawer] [--signed-out]
//          Use `home` (or an empty entry) for the landing page `/`.
// Needs:   the dev server running (default http://localhost:3000) and Microsoft Edge or Google Chrome installed.
// Env:     UI_CHECK_URL, UI_CHECK_EMAIL, UI_CHECK_PASSWORD, UI_CHECK_BROWSER (msedge | chrome)
//          Defaults sign in as the seeded demo user (see prisma/seed.ts). Never point this at production.
// Output:  .ui-check/<timestamp>/*.png and report.json; exits 1 when any check fails.

import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const VIEWPORTS = {
  mobile: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  laptop: { width: 1280, height: 800 },
  desktop: { width: 1536, height: 900 },
};

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const BASE_URL = process.env.UI_CHECK_URL ?? 'http://localhost:3000';
const EMAIL = process.env.UI_CHECK_EMAIL ?? 'demo@devstash.io';
const PASSWORD = process.env.UI_CHECK_PASSWORD ?? '12345678'; // public dev seed password
const BROWSER = process.env.UI_CHECK_BROWSER ?? 'msedge';
// Leading slash optional (Git Bash on Windows rewrites "/dashboard" into a file path; pass "dashboard" there)
const PAGES = [
  ...new Set(
    argValue('pages', 'dashboard,items/snippets')
      .split(',')
      .map((p) => p.trim().replace(/^\/+/, ''))
      .map((p) => (p === 'home' ? '' : p))
      .map((p) => `/${p}`)
  ),
];
// Check pages as a visitor (no saved session), e.g. the landing and auth pages
const SIGNED_OUT = args.includes('--signed-out');
const VIEWPORT_NAMES = argValue('viewports', 'mobile,tablet,desktop').split(',').map((v) => v.trim());
const OPEN_DRAWER = !args.includes('--no-drawer');

const outDir = join('.ui-check', new Date().toISOString().replace(/[:.]/g, '-'));
// Saved session, reused across viewports and runs so we don't trip the sign-in rate limiter
const AUTH_STATE = join('.ui-check', 'auth.json');
mkdirSync(outDir, { recursive: true });

// Runs inside the page. Returns a list of { check, severity, detail } findings.
function inspectPage({ isMobile }) {
  const findings = [];
  const vw = window.innerWidth;

  const describe = (el) => {
    const id = el.id ? `#${el.id}` : '';
    const cls = typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).slice(0, 3).join('.')}` : '';
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return `<${el.tagName.toLowerCase()}${id}${cls}>${text ? ` "${text}"` : ''}`;
  };
  const isVisible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0;
  };
  const clippedByAncestor = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ox = getComputedStyle(p).overflowX;
      if (ox === 'hidden' || ox === 'auto' || ox === 'scroll' || ox === 'clip') return true;
    }
    return false;
  };

  // 1. Horizontal page overflow
  const docWidth = document.documentElement.scrollWidth;
  if (docWidth > vw + 1) {
    const offenders = [...document.body.querySelectorAll('*')]
      .filter((el) => isVisible(el) && el.getBoundingClientRect().right > vw + 1 && !clippedByAncestor(el))
      .sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)
      .slice(0, 5)
      .map((el) => `${describe(el)} right=${Math.round(el.getBoundingClientRect().right)}px`);
    findings.push({
      check: 'horizontal-overflow',
      severity: 'error',
      detail: `Page is ${docWidth}px wide in a ${vw}px viewport (horizontal scrollbar). Widest elements: ${offenders.join(' | ')}`,
    });
  }

  // 2. Nested vertical scroll areas (scrollbar inside scrollbar)
  const scrollers = [...document.querySelectorAll('*')].filter((el) => {
    const s = getComputedStyle(el);
    return isVisible(el) && /(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1;
  });
  for (const el of scrollers) {
    const parent = scrollers.find((p) => p !== el && p.contains(el));
    if (parent) {
      findings.push({
        check: 'nested-scroll',
        severity: 'warning',
        detail: `${describe(el)} scrolls vertically inside ${describe(parent)}`,
      });
    }
  }

  // 3. Page still scrollable behind an open overlay
  const overlayOpen = document.querySelector('[data-slot="sheet-content"], [role="dialog"]');
  const root = document.scrollingElement;
  if (overlayOpen && root && root.scrollHeight > root.clientHeight + 1 && getComputedStyle(document.documentElement).overflow !== 'hidden') {
    findings.push({ check: 'scroll-lock', severity: 'warning', detail: 'Background page can still scroll while an overlay is open' });
  }

  // 4. Font fallback (custom font not applied)
  const bodyFont = getComputedStyle(document.body).fontFamily;
  if (/^\s*("?Times|serif)/i.test(bodyFont)) {
    findings.push({ check: 'font-fallback', severity: 'error', detail: `Body font resolves to "${bodyFont}" (app font not applied)` });
  }
  for (const el of document.querySelectorAll('[data-slot="sheet-content"], [role="dialog"]')) {
    const f = getComputedStyle(el).fontFamily;
    if (/^\s*("?Times|serif)/i.test(f)) {
      findings.push({ check: 'font-fallback', severity: 'error', detail: `${describe(el)} uses "${f}"` });
    }
  }

  // 5. Icon-only controls without an accessible name
  const unnamed = [...document.querySelectorAll('button, a[href], [role="button"]')].filter(
    (el) => isVisible(el) && !(el.textContent || '').trim() && !el.getAttribute('aria-label') && !el.getAttribute('title') && !el.getAttribute('aria-labelledby')
  );
  if (unnamed.length) {
    findings.push({
      check: 'unlabeled-icon-button',
      severity: 'warning',
      detail: `${unnamed.length} icon-only control(s) without aria-label/title, e.g. ${unnamed.slice(0, 3).map(describe).join(' | ')}`,
    });
  }

  // 6. Small touch targets on touch-sized viewports
  if (isMobile) {
    const small = [...document.querySelectorAll('button, a[href], [role="button"], input, select')].filter((el) => {
      if (!isVisible(el)) return false;
      const r = el.getBoundingClientRect();
      return r.width < 24 || r.height < 24;
    });
    if (small.length) {
      findings.push({
        check: 'small-touch-target',
        severity: 'info',
        detail: `${small.length} control(s) smaller than 24x24px, e.g. ${small.slice(0, 3).map(describe).join(' | ')}`,
      });
    }
  }

  // 7. Text that overflows its own box without being truncated
  const spill = [...document.querySelectorAll('h1, h2, h3, p, span, a, button, label')].filter((el) => {
    if (!isVisible(el) || el.children.length > 0) return false;
    const s = getComputedStyle(el);
    return el.scrollWidth > el.clientWidth + 1 && s.overflowX === 'visible' && s.whiteSpace === 'nowrap' && s.textOverflow !== 'ellipsis';
  });
  if (spill.length) {
    findings.push({
      check: 'text-spill',
      severity: 'warning',
      detail: `${spill.length} nowrap text element(s) spill out of their box, e.g. ${spill.slice(0, 3).map(describe).join(' | ')}`,
    });
  }

  return findings;
}

async function signIn(page) {
  await page.goto(`${BASE_URL}/sign-in`, { waitUntil: 'networkidle' });
  await page.fill('#email', EMAIL);
  await page.fill('#password', PASSWORD);
  await page.press('#password', 'Enter');
  try {
    await page.waitForURL(/\/dashboard/, { timeout: 30_000 });
  } catch (err) {
    const shot = join(outDir, 'sign-in-failed.png');
    await page.screenshot({ path: shot });
    throw new Error(`Sign-in did not reach /dashboard (screenshot: ${shot}). Check credentials, rate limiting and the dev server. ${err.message}`);
  }
}

// Returns a storage state path with a valid session, signing in only when the saved one is missing or expired.
async function ensureSession(browser) {
  if (existsSync(AUTH_STATE)) {
    const context = await browser.newContext({ storageState: AUTH_STATE });
    const page = await context.newPage();
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' });
    const valid = !page.url().includes('/sign-in');
    await context.close();
    if (valid) return AUTH_STATE;
  }
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop, locale: 'en-US' });
  const page = await context.newPage();
  await signIn(page);
  await context.storageState({ path: AUTH_STATE });
  await context.close();
  return AUTH_STATE;
}

async function captureScreen(page, name, viewportName, consoleErrors) {
  const file = `${name}-${viewportName}.png`;
  await page.screenshot({ path: join(outDir, file), fullPage: false });
  const findings = await page.evaluate(inspectPage, { isMobile: VIEWPORTS[viewportName].width < 768 });
  for (const msg of consoleErrors.splice(0)) {
    findings.push({ check: 'console-error', severity: 'error', detail: msg.slice(0, 400) });
  }
  return { screen: name, viewport: viewportName, screenshot: join(outDir, file), findings };
}

async function main() {
  const browser = await chromium.launch({ channel: BROWSER, headless: true });
  const results = [];

  try {
    const storageState = SIGNED_OUT ? undefined : await ensureSession(browser);

    for (const viewportName of VIEWPORT_NAMES) {
      const viewport = VIEWPORTS[viewportName];
      if (!viewport) throw new Error(`Unknown viewport "${viewportName}". Use: ${Object.keys(VIEWPORTS).join(', ')}`);

      const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: 'en-US', storageState });
      const page = await context.newPage();
      const consoleErrors = [];
      page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
      page.on('pageerror', (e) => consoleErrors.push(e.message));

      for (const path of PAGES) {
        const name = path.replace(/^\//, '').replace(/[/?=&]/g, '_') || 'root';
        await page.goto(`${BASE_URL}${path}`, { waitUntil: 'networkidle' });
        results.push(await captureScreen(page, name, viewportName, consoleErrors));

        if (OPEN_DRAWER) {
          const card = page.locator('[data-item-card]:visible').first();
          if (await card.count()) {
            // The drawer must fetch the full item on open (lists only carry card data)
            const detailRequest = page
              .waitForRequest((r) => /\/api\/items\/[^/?]+/.test(r.url()), { timeout: 5_000 })
              .then(() => true)
              .catch(() => false);
            await card.click();
            await page.locator('[data-slot="sheet-content"]').waitFor({ state: 'visible' });
            await page.locator('[aria-busy="true"]').waitFor({ state: 'detached', timeout: 15_000 }).catch(() => {});
            await page.waitForTimeout(400); // let the slide-in transition finish
            const drawerResult = await captureScreen(page, `${name}-drawer`, viewportName, consoleErrors);
            if (!(await detailRequest)) {
              drawerResult.findings.push({
                check: 'drawer-fetch',
                severity: 'error',
                detail: 'Opening the item drawer made no /api/items/[id] request (full detail is not fetched on click)',
              });
            }
            results.push(drawerResult);

            // Edit mode: same drawer, inline form, Save / Cancel in the header (nothing is saved)
            const editButton = page.locator('[data-slot="sheet-content"] button[aria-label="Edit item"]');
            if (await editButton.isEnabled().catch(() => false)) {
              await editButton.click();
              await page.locator('#item-drawer-edit-form').waitFor({ state: 'visible', timeout: 5_000 }).catch(() => {});
              results.push(await captureScreen(page, `${name}-drawer-edit`, viewportName, consoleErrors));
              await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
            }

            // Delete confirmation: open it, screenshot, then Escape must close only the dialog (nothing is deleted)
            const deleteButton = page.locator('[data-slot="sheet-content"] button[aria-label="Delete item"]');
            if (await deleteButton.isVisible().catch(() => false)) {
              await deleteButton.click();
              const dialog = page.locator('[data-slot="alert-dialog-content"]');
              await dialog.waitFor({ state: 'visible', timeout: 5_000 }).catch(() => {});
              await page.waitForTimeout(200);
              const dialogResult = await captureScreen(page, `${name}-drawer-delete`, viewportName, consoleErrors);
              await page.keyboard.press('Escape');
              await dialog.waitFor({ state: 'detached', timeout: 5_000 }).catch(() => {});
              if (!(await page.locator('[data-slot="sheet-content"]').isVisible())) {
                dialogResult.findings.push({
                  check: 'dialog-escape',
                  severity: 'error',
                  detail: 'Escape in the delete confirmation also closed the item drawer',
                });
              }
              results.push(dialogResult);
            }

            await page.keyboard.press('Escape');
            await page.locator('[data-slot="sheet-content"]').waitFor({ state: 'detached' }).catch(() => {});
          }
        }

        // New Item dialog (header "Add item"): the dialog, then its type dropdown open (nothing is created)
        const addButton = page.locator('header button[aria-label="Add item"]');
        if (!SIGNED_OUT && (await addButton.isVisible().catch(() => false))) {
          await addButton.click();
          const dialog = page.locator('[data-slot="dialog-content"]');
          await dialog.waitFor({ state: 'visible', timeout: 5_000 }).catch(() => {});
          await page.waitForTimeout(200);
          results.push(await captureScreen(page, `${name}-new-item`, viewportName, consoleErrors));

          const typeTrigger = dialog.locator('[data-slot="select-trigger"]');
          if (await typeTrigger.isVisible().catch(() => false)) {
            await typeTrigger.click();
            await page.locator('[data-slot="select-content"]').waitFor({ state: 'visible', timeout: 5_000 }).catch(() => {});
            await page.waitForTimeout(200);
            results.push(await captureScreen(page, `${name}-new-item-types`, viewportName, consoleErrors));
            await page.keyboard.press('Escape');
            await page.locator('[data-slot="select-content"]').waitFor({ state: 'detached', timeout: 5_000 }).catch(() => {});
          }

          await page.keyboard.press('Escape');
          await dialog.waitFor({ state: 'detached', timeout: 5_000 }).catch(() => {});
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }

  writeFileSync(join(outDir, 'report.json'), JSON.stringify(results, null, 2));

  let errors = 0;
  for (const r of results) {
    const icon = r.findings.some((f) => f.severity === 'error') ? '✖' : r.findings.length ? '!' : '✓';
    console.log(`${icon} ${r.screen} @ ${r.viewport}  ->  ${r.screenshot}`);
    for (const f of r.findings) {
      if (f.severity === 'error') errors++;
      console.log(`    [${f.severity}] ${f.check}: ${f.detail}`);
    }
  }
  console.log(`\nReport: ${join(outDir, 'report.json')}  (${errors} error(s))`);
  process.exitCode = errors > 0 ? 1 : 0;
}

main().catch((err) => {
  console.error(`ui-check failed: ${err.message}`);
  process.exitCode = 2;
});
