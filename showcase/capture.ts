import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, type ChildProcess } from 'node:child_process';
import { chromium } from 'playwright';
import { SHOWCASE_SCENARIOS } from './scenarios.ts';
import type { ShowcaseCaptureResult, ShowcaseManifest } from './types.ts';
import { updateReadmeWithShowcase } from './updateReadme.ts';

const ROOT_DIR = process.cwd();
const OUTPUT_DIR = path.join(ROOT_DIR, 'docs', 'showcase');
const API_PORT = 3099;
const WEB_PORT = 5199;
const API_URL = `http://localhost:${API_PORT}`;
const WEB_URL = `http://localhost:${WEB_PORT}`;

async function waitForHttp(url: string, timeoutMs = 20000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function killTree(child: ChildProcess | null): void {
  if (!child || !child.pid) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(child.pid), '/f', '/t'], {
      stdio: 'ignore',
    });
  } else {
    child.kill('SIGTERM');
  }
}

async function main(): Promise<void> {
  const tempDbPath = path.join(
    os.tmpdir(),
    `vice-list-showcase-${Date.now()}.db`
  );
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  let apiProc: ChildProcess | null = null;
  let webProc: ChildProcess | null = null;

  try {
    console.log('[Showcase] Starting isolated SQLite API server...');
    apiProc = spawn(
      process.platform === 'win32' ? 'npx.cmd' : 'npx',
      ['tsx', 'server/index.ts'],
      {
        cwd: ROOT_DIR,
        env: {
          ...process.env,
          PORT: String(API_PORT),
          VICE_DB_PATH: tempDbPath,
        },
        stdio: 'pipe',
        shell: process.platform === 'win32',
      }
    );

    await waitForHttp(`${API_URL}/api/health`);

    console.log('[Showcase] Starting isolated Vite frontend...');
    webProc = spawn(
      process.platform === 'win32' ? 'npx.cmd' : 'npx',
      ['vite', '--port', String(WEB_PORT), '--strictPort'],
      {
        cwd: ROOT_DIR,
        env: {
          ...process.env,
          VITE_API_URL: API_URL,
        },
        stdio: 'pipe',
        shell: process.platform === 'win32',
      }
    );

    await waitForHttp(WEB_URL);

    console.log('[Showcase] Launching headless Chromium...');
    const browser = await chromium.launch({ headless: true });

    const results: ShowcaseCaptureResult[] = [];

    for (const scenario of SHOWCASE_SCENARIOS) {
      const viewport = scenario.viewport || { width: 1440, height: 900 };

      if (scenario.resetBefore) {
        await fetch(`${API_URL}/api/state/reset`, { method: 'POST' });
      }

      const context = await browser.newContext({
        viewport,
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();

      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });
      page.on('pageerror', (err) => {
        pageErrors.push(err.message);
      });

      console.log(`[Showcase] Capturing ${scenario.id} — ${scenario.title}`);
      await scenario.run(page, WEB_URL);

      const fileName = `${scenario.id}.png`;
      const absPath = path.join(OUTPUT_DIR, fileName);
      await page.screenshot({ path: absPath, fullPage: false });

      results.push({
        id: scenario.id,
        title: scenario.title,
        category: scenario.category,
        caption: scenario.caption,
        hero: Boolean(scenario.hero),
        file: `docs/showcase/${fileName}`,
        viewport,
        consoleErrors,
        pageErrors,
      });

      await context.close();
    }

    await browser.close();

    const totalErrors = results.reduce(
      (sum, item) => sum + item.consoleErrors.length + item.pageErrors.length,
      0
    );

    const manifest: ShowcaseManifest = {
      generatedAt: new Date().toISOString(),
      totalScenarios: results.length,
      totalErrors,
      items: results,
    };

    const manifestPath = path.join(OUTPUT_DIR, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

    const readmePath = path.join(ROOT_DIR, 'README.md');
    updateReadmeWithShowcase(readmePath, manifest);

    console.log(
      `[Showcase] Captured ${results.length} screenshots -> docs/showcase/ (errors: ${totalErrors})`
    );
    console.log('[Showcase] Updated README.md showcase section.');

    if (totalErrors > 0) {
      console.warn('[Showcase] Console/page errors detected. Inspect docs/showcase/manifest.json.');
    }
  } finally {
    killTree(webProc);
    killTree(apiProc);
    for (const suffix of ['', '-wal', '-shm']) {
      const f = `${tempDbPath}${suffix}`;
      if (fs.existsSync(f)) {
        try {
          fs.unlinkSync(f);
        } catch {
          // ignore on Windows file lock release
        }
      }
    }
  }
}

main().catch((err) => {
  console.error('[Showcase] Failed:', err);
  process.exit(1);
});
