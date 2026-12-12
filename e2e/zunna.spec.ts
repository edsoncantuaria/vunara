import { expect, test } from '@playwright/test';

test('landing, login, agenda, prontuário e cobrança parcial', async ({ page }) => {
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
  await expect(page.getByText('Thor').first()).toBeVisible();
  await expect(page.getByText('Vacinas vencendo')).toBeVisible();

  await page.getByRole('button', { name: /Prontuários/ }).first().click();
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
  await page.getByRole('button', { name: 'Confirmar recebimento' }).first().click();
  await page.getByLabel(/Valor agora/).fill('160');
  await page.getByRole('button', { name: 'Confirmar recebimento' }).last().click();
  await expect(page.getByText(/Recebimento confirmado/)).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflow).toBe(false);
  expect(errors).toEqual([]);
});

test('cadastro de clínica nova abre a agenda vazia', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Meu nome').fill('Paula Veterinária');
  await page.getByLabel('Nome da minha clínica').fill('Vet Paula');
  await page.getByLabel('Meu e-mail').fill(`paula-${Date.now()}@teste.com`);
  await page.getByLabel('Minha senha', { exact: true }).fill('senha-forte-1');
  await page.getByLabel('Confirmo a senha').fill('senha-forte-1');
  await page.getByRole('button', { name: /Criar e abrir/ }).click();
  await expect(page.getByRole('heading', { name: 'Minha agenda' })).toBeVisible();
  await expect(page.getByText('Vet Paula').first()).toBeVisible();
});
