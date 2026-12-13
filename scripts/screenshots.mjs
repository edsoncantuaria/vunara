import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const port = process.env.PORT ?? '8791';
const base = `http://127.0.0.1:${port}`;
await mkdir('capturas', { recursive: true });
await mkdir('docs/assets', { recursive: true });

const server = spawn('bash', ['scripts/serve-demo.sh'], { stdio: 'ignore', env: { ...process.env, PORT: port } });
try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${base}/up`)).ok) break; } catch { /* sobe ainda */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  const browser = await chromium.launch();
  const shots = [
    ['landing', '/', null],
    ['agenda', '/app', null],
    ['prontuario', '/app?tab=prontuario', null],
    ['petshop', '/app?tab=petshop', null],
  ];
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: width > 900 ? 900 : 844 } });
    await page.goto(`${base}/login`);
    await page.getByLabel('E-mail').fill('demo@zunna.test');
    await page.getByLabel('Senha').fill('demo-zunna-2026');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await page.getByRole('heading', { name: 'Agenda' }).waitFor();
    for (const [name, path] of shots) {
      await page.goto(`${base}${path}`);
      await page.waitForTimeout(600);
      await page.screenshot({ path: `capturas/${name}-${width}.png` });
      if (width === 1440) await page.screenshot({ path: `docs/assets/${name}-1440.png` });
    }
    await page.close();
  }
  await browser.close();
} finally {
  server.kill('SIGTERM');
}
