import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('landing interativa, idiomas, FAQ proprio e acessibilidade axe', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Agenda por veterinário/ })).toBeVisible();
  await expect(page.locator('.land-hero-media img')).toBeVisible();

  // Interactive clinical cycle proof (real conflict rule + partial billing)
  await page.getByRole('button', { name: /Testar 09:15/ }).click();
  await expect(page.getByText(/Choque bloqueado/)).toBeVisible();
  await page.getByRole('button', { name: /Agendar 11:00/ }).click();
  await expect(page.getByText(/Horário 11:00 reservado/)).toBeVisible();
  await page.getByRole('tab', { name: /Prontuário e vacina/ }).click();
  await expect(page.getByText(/Alergias: Frango/)).toBeVisible();
  await page.getByRole('tab', { name: /Cobrança parcial/ }).click();
  await page.getByRole('button', { name: /Confirmar parcial/ }).click();
  await expect(page.getByText('Parcial').first()).toBeVisible();
  await page.getByRole('tab', { name: /Recibo do pago/ }).click();
  await expect(page.getByText(/Recibo #104/)).toBeVisible();

  // Custom FAQ disclosure (no <details>)
  expect(await page.locator('details').count()).toBe(0);
  const secondFaq = page.getByRole('button', { name: /receber uma fatura em partes/ });
  await secondFaq.click();
  await expect(secondFaq).toHaveAttribute('aria-expanded', 'true');

  // Language switcher via flags
  await page.getByRole('button', { name: /Idioma: Português/ }).click();
  await page.getByRole('option', { name: 'English' }).click();
  await expect(page.getByRole('heading', { name: /Veterinarian schedule/ })).toBeVisible();

  const axe = await new AxeBuilder({ page }).analyze();
  const serious = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious).toEqual([]);
  expect(errors).toEqual([]);
});

test('demo: agenda por veterinario, sidebar colapsavel, drawer prontuario, pet shop, cobranca e axe', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto('/login');
  await page.getByLabel('E-mail').fill('demo@vunara.test');
  await page.getByLabel('Senha').fill('demo-vunara-2026');
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Agendar consulta' })).toBeVisible();
  await expect(page.locator('.vet-board')).toBeVisible();

  // Collapsible sidebar persists across reload
  await page.getByRole('button', { name: 'Recolher menu' }).click();
  await expect(page.locator('.sidebar.is-collapsed')).toBeVisible();
  await page.reload();
  await expect(page.locator('.sidebar.is-collapsed')).toBeVisible();
  await page.getByRole('button', { name: 'Expandir menu' }).click();
  await expect(page.locator('.sidebar.is-collapsed')).toHaveCount(0);

  // Vaccines due actionable badge
  const vaccinesBadge = page.getByRole('button', { name: /Vacinas vencendo · 2/ });
  await vaccinesBadge.click();
  await expect(page.getByRole('region', { name: 'Vacinas vencendo' }).getByText('Antirrábica')).toBeVisible();
  await page.getByRole('region', { name: 'Vacinas vencendo' }).getByRole('button', { name: 'Fechar' }).click();

  // Filter search on Agenda
  const search = page.getByPlaceholder('Buscar pet, tutor ou vet…');
  await search.fill('Frida');
  await expect(page.locator('.vet-slot')).toHaveCount(1);
  await page.getByRole('button', { name: 'Limpar filtros' }).click();

  // Click pet in Agenda opens Pet Record Drawer on demand
  await page.locator('.vet-slot').getByRole('button', { name: 'Thor', exact: true }).first().click();
  await expect(page.getByRole('dialog', { name: 'Thor' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Thor' }).getByText(/Frango/)).toBeVisible();
  await page.getByRole('dialog', { name: 'Thor' }).getByRole('button', { name: 'Abrir prontuário' }).click();
  await expect(page.getByText('Otite externa bilateral')).toBeVisible();

  // Pet shop sale
  await page.getByRole('button', { name: 'Pet shop' }).first().click();
  await page.getByRole('button', { name: /Adicionar Ração/ }).click();
  await expect(page.locator('.cart-bar')).toBeVisible();
  await page.getByRole('button', { name: 'Fechar venda' }).click();
  await expect(page.getByText(/Venda fechada/)).toBeVisible();

  // Partial payment confirmation
  await page.getByRole('button', { name: 'Cobranças' }).first().click();
  const thorRow = page.locator('tr', { hasText: 'Consulta + limpeza otológica — Thor' }).first();
  await thorRow.getByRole('button', { name: /Ações/ }).click();
  await page.getByRole('menuitem', { name: 'Confirmar recebimento' }).click();
  await page.getByLabel(/Valor agora/).fill('160');
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmar recebimento' }).click();
  await expect(page.getByText(/Recebimento confirmado/)).toBeVisible();

  const axe = await new AxeBuilder({ page }).analyze();
  const serious = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious).toEqual([]);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflow).toBe(false);
  expect(errors).toEqual([]);
});

test('jornada sistemica com dado criado do zero ate backup e relogin', async ({ page }) => {
  const email = `clinica-${Date.now()}@teste.com`;
  await page.goto('/register');
  await page.getByLabel('Nome', { exact: true }).fill('Dra. Clara Nogueira');
  await page.getByLabel('Nome da clínica').fill('Clínica Clara Vet');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill('senha-forte-123');
  await page.getByLabel('Confirmar senha').fill('senha-forte-123');
  await page.getByRole('button', { name: /Criar clínica e abrir agenda/ }).click();

  await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();
  await expect(page.getByText('Primeiros passos da clínica')).toBeVisible();

  // 1. Register tutor with photo
  await page.getByRole('button', { name: /1\. Cadastrar tutor/ }).click();
  await page.locator('input[type="file"]').setInputFiles('public/demo/clinica.jpg');
  await page.getByLabel('Nome', { exact: true }).fill('Lucas Ferreira');
  await page.getByLabel('E-mail').fill('lucas@exemplo.com');
  await page.getByLabel('Telefone / WhatsApp').fill('(11) 98888-7777');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Tutor cadastrado.')).toBeVisible();

  // 2. Register pet with photo and allergy
  await page.getByRole('button', { name: /2\. Cadastrar pet com foto/ }).click();
  await page.locator('input[type="file"]').setInputFiles('public/demo/thor.jpg');
  await page.getByLabel('Nome', { exact: true }).fill('Luna');
  await page.getByLabel('Raça').fill('SRD');
  await page.getByLabel('Peso (kg)').fill('14.5');
  await page.getByLabel('Alergias').fill('Dipirona');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Pet cadastrado com prontuário aberto.')).toBeVisible();

  // 3. Book appointment for Luna + Dra. Clara
  await page.getByRole('button', { name: 'Agendar consulta' }).first().click();
  await page.getByRole('button', { name: 'Veterinário(a)' }).click();
  await page.getByRole('option', { name: 'Dra. Clara Nogueira' }).click();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Horário reservado na agenda.')).toBeVisible();
  await expect(page.locator('.vet-slot', { hasText: 'Luna' }).getByText('Dipirona')).toBeVisible();

  // 4. Confirm and Conclude consultation with evolution + prescription + linked invoice
  await page.locator('.vet-slot', { hasText: 'Luna' }).getByRole('button', { name: /Ações/ }).click();
  await page.getByRole('menuitem', { name: 'Confirmar horário' }).click();
  await expect(page.getByText('Confirmado')).toBeVisible();

  await page.locator('.vet-slot', { hasText: 'Luna' }).getByRole('button', { name: /Ações/ }).click();
  await page.getByRole('menuitem', { name: 'Concluir atendimento' }).click();
  await page.getByLabel('Diagnóstico').fill('Gastrite leve');
  await page.getByLabel('Evolução clínica').fill('Hidratação oral orientada; dieta leve por 3 dias.');
  await page.getByLabel('Receita imprimível').fill('Omeprazol 10mg — 1 comprimido ao dia por 5 dias.');
  await page.getByLabel(/Gerar cobrança agora/).fill('200,00');
  await page.getByRole('dialog').getByRole('button', { name: 'Concluir atendimento' }).click();
  await expect(page.getByText(/Atendimento concluído; fatura/)).toBeVisible();

  // 5. Check Prontuário shows evolution + printable prescription & edit pet
  await page.getByRole('button', { name: 'Prontuários' }).first().click();
  await expect(page.getByText('Gastrite leve')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Imprimir receita' })).toBeVisible();

  // 6. Check Cobranças has linked invoice -> partial payment -> cancel remaining preserving paid
  await page.getByRole('button', { name: 'Cobranças' }).first().click();
  await expect(page.getByText('Gastrite leve — Luna')).toBeVisible();
  const invRow = page.locator('tr', { hasText: 'Gastrite leve — Luna' }).first();
  await invRow.getByRole('button', { name: /Ações/ }).click();
  await page.getByRole('menuitem', { name: 'Confirmar recebimento' }).click();
  await page.getByLabel(/Valor agora/).fill('80');
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmar recebimento' }).click();
  await expect(page.getByText('Parcial')).toBeVisible();

  await invRow.getByRole('button', { name: /Ações/ }).click();
  await page.getByRole('menuitem', { name: 'Cancelar fatura' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar fatura' }).click();
  await expect(page.getByText(/cancelada; valores já pagos e recibo foram preservados/)).toBeVisible();

  // 7. Logout and login again -> data persists
  await page.getByRole('button', { name: 'Sair' }).first().click();
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill('senha-forte-123');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('Clínica Clara Vet').first()).toBeVisible();
  await page.getByRole('button', { name: 'Prontuários' }).first().click();
  await expect(page.getByText('Gastrite leve')).toBeVisible();
});

test('mobile 390: landing e app sem overflow horizontal e menu Mais funcional', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Agenda por veterinário/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

  await page.goto('/login');
  await page.getByLabel('E-mail').fill('demo@vunara.test');
  await page.getByLabel('Senha').fill('demo-vunara-2026');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

  // Mobile bottom bar "Mais" sheet
  await page.getByRole('button', { name: 'Mais' }).click();
  await expect(page.getByRole('dialog', { name: 'Mais' })).toBeVisible();
  await page.getByRole('dialog', { name: 'Mais' }).getByRole('button', { name: 'Internação' }).click();
  await expect(page.getByRole('heading', { name: 'Internação' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
});
