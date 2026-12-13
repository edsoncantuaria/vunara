# Zunna

Gestão de clínica veterinária e pet shop num prontuário só: agenda da semana, prontuário de
cada pet com foto, raça, peso e alergias, evolução registrada, receita imprimível, exames
anexados, lembrete de vacina ao tutor por e-mail, baias da internação controladas, banho e
tosa agendados, pet shop com baixa de estoque e fatura inteira ou parcial (1–12x) via Pix,
Stripe ou Mercado Pago — com recibo para o tutor.

![Landing da Zunna como prontuário aberto sobre campo tijolo profundo com abas laterais verticais, agenda de hoje e carimbo de vacina](docs/assets/landing-1440.png)
![Agenda do dia com foto do pet nos compromissos e vacinas vencendo](docs/assets/agenda-1440.png)
![Prontuário do pet com alergias, vacinas, evoluções e receita](docs/assets/prontuario-1440.png)
![Pet shop com foto de produto, estoque e PDV](docs/assets/petshop-1440.png)

English: [README.md](README.md) · Español: [README.es.md](README.es.md)

## Stack

- **Laravel 12 + PHP 8.4+**: Eloquent, policies (dono / veterinário / recepção), fila no banco para o
  lembrete de vacina, scheduler diário, Pint e PHPUnit com SQLite em memória
- **Inertia + React + TypeScript**, componentes próprios (modal, aviso, seletor, calendário e foto —
  zero UI nativa)
- **SQLite** no dev e nos testes; Nunito Sans self-hosted; interface em pt-BR, inglês e espanhol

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

Primeiro uso: criar a conta de dono da clínica, cadastrar tutores e pets (com foto) e marcar a
semana. Adicionar veterinários e recepção em "Clínica" — recepção agenda e vende, veterinário escreve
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
