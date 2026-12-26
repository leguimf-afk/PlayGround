#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd -P)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory}"
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p test -n "$CAPTURE_URL"

export CAPTURE_URL CAPTURE_DIR
/usr/bin/time -p node --input-type=module - <<'NODE'
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright');
const require = createRequire(join(runtime, 'package.json'));
let browser;
let exitCode = 1;
const infra = error => Object.assign(error instanceof Error ? error : new Error(String(error)), { exitCode: 75 });

try {
  const { chromium } = require('playwright');
  const configPath = join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  if (process.platform === 'linux') {
    try { process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim(); }
    catch (error) { throw infra(error); }
  }
  try { browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }); }
  catch (error) { throw infra(error); }

  const origin = new URL(process.env.CAPTURE_URL).origin;
  for (const [name, width, height, mobile] of [
    ['desktop', 1440, 900, false],
    ['mobile', 390, 844, true]
  ]) {
    let page;
    try {
      page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
    } catch (error) { throw infra(error); }

    const defects = [];
    const transient = [];
    page.on('pageerror', error => defects.push(`JavaScript exception: ${error.message}`));
    page.on('console', message => {
      if (message.type() !== 'error') return;
      const text = message.text();
      if (/net::ERR_|timed out|ERR_NAME_NOT_RESOLVED|ERR_CONNECTION|ERR_TUNNEL/i.test(text)) transient.push(text);
      else defects.push(`Browser console error: ${text}`);
    });
    page.on('response', response => {
      if (response.status() < 400) return;
      const url = response.url();
      const error = `HTTP ${response.status()} for ${url}`;
      if (new URL(url).origin === origin) {
        if ([408, 429, 500, 502, 503, 504].includes(response.status())) transient.push(error);
        else defects.push(error);
      } else transient.push(error);
    });

    let response;
    try { response = await page.goto(process.env.CAPTURE_URL, { waitUntil: 'load', timeout: 45000 }); }
    catch (error) { await page.close().catch(() => {}); throw infra(error); }
    if (!response?.ok()) {
      const status = response?.status();
      await page.close().catch(() => {});
      if (!response || [408, 429, 500, 502, 503, 504].includes(status)) throw infra(`Temporary navigation response: ${status ?? 'no response'}`);
      throw new Error(`Preview returned HTTP ${status}`);
    }

    try {
      await page.locator('canvas').waitFor({ state: 'visible', timeout: 30000 });
      await page.waitForFunction(() => {
        const canvas = document.querySelector('canvas');
        return !!canvas && canvas.width > 0 && canvas.height > 0 &&
          !!(canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) &&
          document.title.includes('SCP-8000') && document.querySelector('.topbar')?.innerText.includes('SITE-64');
      }, { timeout: 30000 });
      await page.waitForTimeout(1200);
      if (transient.length) throw infra(transient.join('; '));
      if (defects.length) throw new Error(defects.join('; '));
      await page.screenshot({ path: join(process.env.CAPTURE_DIR, `final-${name}.png`), timeout: 30000 });
      console.log(`Captured rendered ${name} view at ${width}x${height}.`);
    } catch (error) {
      await page.close().catch(() => {});
      throw error;
    }
    await page.close();
  }
  exitCode = 0;
} catch (error) {
  console.error(error?.stack || error);
  exitCode = error?.exitCode || 1;
} finally {
  if (browser) {
    try { await browser.close(); }
    catch (error) { console.error(`Browser cleanup failed: ${error.message}`); if (exitCode === 0) exitCode = 75; }
  }
}
process.exitCode = exitCode;
NODE
