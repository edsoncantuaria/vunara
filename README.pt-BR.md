# Zunna

Gestão de clínica veterinária e pet shop num prontuário só: eu marco a semana, abro o prontuário de
cada pet com foto, raça, peso e alergias, registro a evolução, imprimo a receita, anexo exames,
lembro o tutor da vacina por e-mail, controlo as baias da internação, agendo banho e tosa, vendo no
pet shop com baixa de estoque e cobro a fatura inteira ou uma parte (1–12x) via Pix, Stripe ou
Mercado Pago — com recibo para o tutor.

![Landing da Zunna em campo vermelho-tijolo com a folha da agenda de hoje](docs/assets/landing-1440.png)
![Agenda da semana com horários e vacinas vencendo](docs/assets/agenda-1440.png)
![Prontuário do pet com alergias, vacinas, evoluções e receita](docs/assets/prontuario-1440.png)
![Pet shop com foto de produto, estoque e PDV](docs/assets/petshop-1440.png)

English: [README.md](README.md) · Español: [README.es.md](README.es.md)

## Stack

- **Laravel 12 + PHP 8.4+**: Eloquent, policies (dono / veterinário / recepção), fila no banco para o
  lembrete de vacina, scheduler diário, Pint e PHPUnit com SQLite em memória
- **Inertia + React + TypeScript**, componentes próprios (modal, aviso, seletor, calendário e foto —
  zero UI nativa)
- **SQLite** no dev e nos testes; IBM Plex Sans self-hosted; interface em pt-BR, inglês e espanhol,
  em primeira pessoa

## Rodar

```bash
composer install
npm ci
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
npm run build
php artisan serve          # http://127.0.0.1:8000
php artisan queue:work     # e-mail de lembrete de vacina
php artisan schedule:work  # varredura diária às 08:00
```

Primeiro uso: crio a conta de dono da clínica, cadastro tutores e pets (com foto) e marco a semana.
Adiciono veterinários e recepção em "Minha clínica" — recepção agenda e vende, veterinário escreve
no prontuário, dono vê relatórios e configurações.

Só para capturas e testes, `SEED_DEMO=1 php artisan migrate:fresh --seed` carrega dados fictícios
(Clínica Horizonte Vet). Nunca ligado por padrão.

Docker: `docker compose up --build` (app + fila + scheduler, volume SQLite).

## Configuração (ambiente)

Veja a tabela no [README em inglês](README.md): `MAIL_*` (SMTP real), `PAYMENT_PROVIDER`
(`pix`/`stripe`/`mercadopago`) e as chaves de cada provedor. Webhooks
`POST /webhooks/pix|stripe|mercadopago` verificam assinatura antes de baixar qualquer pagamento.
Pagamento parcial mantém o saldo aberto; a recepção também confirma recebimento manual e imprime o recibo.

## Verificar

```bash
vendor/bin/pint --test
npm run check
php artisan test
npm run test:e2e
npm run screenshots
```

Decisões: [docs/decisions.md](docs/decisions.md). Licença: MIT.
