import { expect, test } from '@playwright/test';

test('landing, login, agenda do dia, menu de ações, filtro, prontuário e cobrança parcial', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Eu cuido dos pets/ })).toBeVisible();
  await expect(page.getByText('Minha agenda de hoje')).toBeVisible();

  await page.getByRole('link', { name: 'Entrar' }).first().click();
  await page.getByLabel('Meu e-mail').fill('demo@zunna.test');
  await page.getByLabel('Minha senha').fill('demo-zunna-2026');
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page.getByRole('heading', { name: 'Minha agenda' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Novo agendamento' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Atendimento' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Loja' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Gestão' })).toBeVisible();

  // Agenda opens on Today with pet photo in each appointment row
  await expect(page.getByRole('tab', { name: /^Hoje/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.agenda-row img[alt="Thor"]').first()).toBeVisible();
  await expect(page.getByText('Vacinas vencendo')).toBeVisible();

  // Filter search on Agenda
  const initialCount = await page.locator('.agenda-row').count();
  expect(initialCount).toBeGreaterThan(1);
  const search = page.getByPlaceholder('Buscar pet, tutor ou vet…');
  await search.fill('Frida');
  await expect(page.locator('.agenda-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(page.locator('.agenda-row')).toHaveCount(initialCount);

  // CTA "Novo agendamento" opens modal
  await page.getByRole('button', { name: 'Novo agendamento' }).click();
  await expect(page.getByRole('dialog', { name: 'Novo agendamento' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Row action menu "…" on Agenda navigates to Prontuário
  await page.getByRole('button', { name: 'Ações — Thor' }).first().click();
  await expect(page.getByRole('menuitem', { name: 'Atendi' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Abrir prontuário' }).click();

  await expect(page.getByText('Otite externa bilateral')).toBeVisible();
  await expect(page.getByText(/Alergias: Frango/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Imprimir receita' })).toBeVisible();

  await page.getByRole('button', { name: /Pet shop/ }).first().click();
  await expect(page.getByText('Ração premium cães 10,1 kg')).toBeVisible();
  await page.getByRole('button', { name: /Adicionar Ração/ }).click();
  await page.getByRole('button', { name: 'Fechar venda' }).click();
  await expect(page.getByText(/Venda fechada/)).toBeVisible();

  await page.getByRole('button', { name: /Cobranças/ }).first().click();
  await expect(page.getByText('Consulta + limpeza otológica — Thor')).toBeVisible();
  const thorRow = page.locator('tr', { hasText: 'Consulta + limpeza otológica — Thor' }).first();
  await thorRow.getByRole('button', { name: /Ações/ }).click();
  await page.getByRole('menuitem', { name: 'Confirmar recebimento' }).click();
  await page.getByLabel(/Valor agora/).fill('160');
  await page.getByRole('button', { name: 'Confirmar recebimento' }).last().click();
  await expect(page.getByText(/Recebimento confirmado/)).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflow).toBe(false);
  expect(errors).toEqual([]);
});

test('cadastro de clínica nova abre a agenda do dia vazia com CTA', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Meu nome').fill('Paula Veterinária');
  await page.getByLabel('Nome da minha clínica').fill('Vet Paula');
  await page.getByLabel('Meu e-mail').fill(`paula-${Date.now()}@teste.com`);
  await page.getByLabel('Minha senha', { exact: true }).fill('senha-forte-1');
  await page.getByLabel('Confirmo a senha').fill('senha-forte-1');
  await page.getByRole('button', { name: /Criar e abrir/ }).click();
  await expect(page.getByRole('heading', { name: 'Minha agenda' })).toBeVisible();
  await expect(page.getByText('Vet Paula').first()).toBeVisible();
  await expect(page.getByText('Nenhum agendamento para este dia.')).toBeVisible();
  await expect(page.locator('.empty').getByRole('button', { name: 'Novo agendamento' })).toBeVisible();
});
