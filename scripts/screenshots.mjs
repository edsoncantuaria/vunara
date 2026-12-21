import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const port = process.env.PORT ?? '8791';
const base = `http://127.0.0.1:${port}`;
await mkdir('capturas-depois', { recursive: true });
await mkdir('docs/assets', { recursive: true });

const server = spawn('bash', ['scripts/serve-demo.sh'], { stdio: 'ignore', env: { ...process.env, PORT: port } });
try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${base}/up`)).ok) break; } catch { /* sobe ainda */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  const browser = await chromium.launch();

  // Desktop 1440 shots
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await desktop.goto(`${base}/`);
  await desktop.waitForTimeout(500);
  await desktop.screenshot({ path: 'capturas-depois/landing-inicial-1440.png' });
  await desktop.screenshot({ path: 'docs/assets/landing-1440.png' });

  // OG 1200x630
  await desktop.setViewportSize({ width: 1200, height: 630 });
  await desktop.waitForTimeout(250);
  await desktop.screenshot({ path: 'public/og-vunara.png' });
  await desktop.setViewportSize({ width: 1440, height: 900 });

  await desktop.goto(`${base}/login`);
  await desktop.waitForTimeout(400);
  await desktop.screenshot({ path: 'capturas-depois/login-1440.png' });

  await desktop.getByLabel('E-mail').fill('demo@vunara.test');
  await desktop.getByLabel('Senha').fill('demo-vunara-2026');
  await desktop.getByRole('button', { name: 'Entrar' }).click();
  await desktop.getByRole('heading', { name: 'Agenda' }).waitFor();
  await desktop.waitForTimeout(500);
  await desktop.screenshot({ path: 'capturas-depois/sistema-1440.png' });
  await desktop.screenshot({ path: 'docs/assets/agenda-1440.png' });

  const tabs = [
    ['prontuario', '/app?tab=prontuario', 'docs/assets/prontuario-1440.png'],
    ['internacao', '/app?tab=internacao', null],
    ['petshop', '/app?tab=petshop', 'docs/assets/petshop-1440.png'],
    ['cobrancas', '/app?tab=cobrancas', null],
    ['relatorios', '/app?tab=relatorios', null],
  ];
  for (const [name, path, docOut] of tabs) {
    await desktop.goto(`${base}${path}`);
    await desktop.waitForTimeout(450);
    await desktop.screenshot({ path: `capturas-depois/${name}-1440.png` });
    if (docOut) await desktop.screenshot({ path: docOut });
  }
  await desktop.close();

  // Mobile 390 shots
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobile.goto(`${base}/`);
  await mobile.waitForTimeout(500);
  await mobile.screenshot({ path: 'capturas-depois/landing-390.png' });

  await mobile.goto(`${base}/login`);
  await mobile.getByLabel('E-mail').fill('demo@vunara.test');
  await mobile.getByLabel('Senha').fill('demo-vunara-2026');
  await mobile.getByRole('button', { name: 'Entrar' }).click();
  await mobile.getByRole('heading', { name: 'Agenda' }).waitFor();
  await mobile.waitForTimeout(500);
  await mobile.screenshot({ path: 'capturas-depois/sistema-390.png' });
  await mobile.close();

  await browser.close();
} finally {
  server.kill('SIGTERM');
}
