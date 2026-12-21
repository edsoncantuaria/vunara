# Vunara

Gestão de clínica veterinária e pet shop na mesma bancada: agenda por veterinário com trava de
choque, tutores e pets com foto, raça, peso e alergias sempre visíveis, prontuário com evolução e
receita imprimível, vacinas com lembrete por e-mail em fila, exames PDF/imagem por MIME real,
internação por baia, banho e tosa, pet shop com estoque transacional e cobrança total ou parcial
(1–12x) via Pix BR Code, Stripe ou Mercado Pago — com recibo e backup de dados.

![Landing da Vunara com foto real de atendimento veterinário e prova interativa do ciclo clínico](docs/assets/landing-1440.png)
![Agenda por veterinário com foto do pet, alerta de alergias e vacinas vencendo](docs/assets/agenda-1440.png)
![Prontuário do pet com alergias, vacinas, evolução clínica e receita imprimível](docs/assets/prontuario-1440.png)
![Pet shop com foto de produto, controle de estoque e venda no balcão](docs/assets/petshop-1440.png)

English: [README.md](README.md) · Español: [README.es.md](README.es.md)

## O que faz

- **Agenda por veterinário**: agendar, confirmar, remarcar (revalidando choque do veterinário),
  marcar falta, cancelar preservando histórico ou concluir o atendimento gravando evolução, receita
  imprimível, fatura ligada e retorno opcional.
- **Prontuário, vacinas e exames**: cadastrar e editar tutores e pets com foto validada por magic
  bytes; alergias visíveis na agenda, no drawer e na receita; vacinas disparam lembretes diários
  por e-mail (`vunara:vaccine-reminders` às 08h); exames aceitam PDF ou imagem por MIME real.
- **Internação e banho e tosa**: trava de baia ocupada até a alta; agenda dedicada de estética.
- **Pet shop e cobrança**: cadastrar e editar produtos com foto e estoque; venda baixa estoque em
  transação e abre fatura; cobrança total ou parcial (1–12x) via Pix BR Code, Stripe ou Mercado
  Pago com webhook assinado e idempotente, confirmação manual no balcão, cancelamento de fatura
  preservando valores já pagos e recibo imprimível.
- **Papéis e exportação**: políticas para dono(a), veterinário(a) e recepção com isolamento entre
  clínicas; exportação CSV (faturas, agenda, vacinas) e backup completo em JSON.

## Limites honestos

- Provedores de pagamento (`pix`, `stripe`, `mercadopago`) exigem chaves reais por variável de
  ambiente. Sem chave configurada, a cobrança online falha de forma visível e a confirmação manual
  no balcão continua disponível.
- Lembretes de vacina e recuperação de senha exigem SMTP real (`MAIL_*`); sem SMTP, a recuperação
  falha visivelmente sem simular envio.
- Dados fictícios (`Clínica Horizonte Vet`) só entram com `SEED_DEMO=1` e nunca ficam ativos por
  padrão em produção.

## Rodar localmente

```bash
composer install
npm ci
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
npm run build
php artisan serve          # http://127.0.0.1:8000
php artisan queue:work     # fila de e-mail de vacinas
php artisan schedule:work  # varredura diária às 08:00
```

Seed de demonstração (apenas capturas e testes): `SEED_DEMO=1 php artisan migrate:fresh --seed`.

Docker: `docker compose up --build`. Em produção com HTTPS, ativar `SESSION_SECURE_COOKIE=true`.
Tabela completa de variáveis de ambiente no [README em inglês](README.md).

## Ecossistema

Funciona de forma independente e pode se conectar a cobrança Pix no **Iltro**, leads/tutores no
**Ostiva**, lembretes por WhatsApp via **Nuncia** / **Dofri** e visão consolidada no **Gralo**.

## Validação

```bash
vendor/bin/pint --test
npm run check
php artisan test
npm run build
npm run test:e2e
npm run screenshots
```

## Crédito de imagem

- Foto clínica da landing: *Close-up of a veterinarian examining a maltese dog with a stethoscope*,
  por **Nenad Stojkovic**, licença **CC BY 2.0**, via Wikimedia Commons.
- Bandeiras do seletor de idioma: `flag-icons` (MIT, embutidas localmente).

Decisões: [docs/decisions.md](docs/decisions.md). Licença: MIT.
