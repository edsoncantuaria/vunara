# Vunara

Veterinary clinic and pet shop management on one clinical workbench: per-veterinarian schedule with
conflict lock, pet parent and pet records (photo, breed, weight, allergies), clinical notes with
printable prescriptions, queued email vaccine reminders, PDF/image exams validated by real MIME
type, kennel occupancy lock for hospitalized pets, bath & grooming, pet shop POS with transactional
stock deduction, and full or partial billing (1–12 installments) via Pix BR Code, Stripe or Mercado
Pago — with printable receipts and JSON/CSV data export.

![Vunara editorial landing with real veterinary consultation photo and interactive clinical cycle](docs/assets/landing-1440.png)
![Per-veterinarian daily schedule with pet photos, allergy alerts and vaccines due](docs/assets/agenda-1440.png)
![Pet medical record with allergies, vaccines, clinical notes and printable prescription](docs/assets/prontuario-1440.png)
![Pet shop catalog with product photos, stock control and point of sale](docs/assets/petshop-1440.png)

Português: [README.pt-BR.md](README.pt-BR.md) · Español: [README.es.md](README.es.md)

## What it does

- **Schedule per veterinarian**: book, confirm, reschedule (revalidating vet conflicts), mark
  no-show, cancel preserving history, or conclude a consultation while writing clinical notes,
  issuing a printable prescription, opening a linked invoice and scheduling a follow-up return.
- **Medical records, vaccines & exams**: create and edit pet parents and pets with magic-byte
  validated photos; allergies stay visible across schedule, drawer and prescription; vaccines queue
  daily email reminders (`vunara:vaccine-reminders` at 08:00); exams accept PDF/image by real MIME.
- **Hospitalization & grooming**: kennel lock blocks double occupancy until discharge; dedicated
  bath & grooming schedule.
- **Pet shop & billing**: create/edit products with photo and stock; counter sales decrement stock
  atomically and open an invoice; full or partial payments (1–12x) via Pix BR Code, Stripe or
  Mercado Pago with signed idempotent webhooks, manual desk confirmation, invoice cancellation
  preserving paid history, and printable receipts.
- **Roles & export**: owner / veterinarian / front-desk policies with multi-clinic isolation; CSV
  reports (invoices, appointments, vaccines) and full clinic JSON backup.

## Honest limits

- Payment providers (`pix`, `stripe`, `mercadopago`) require real server credentials via environment
  variables. Without keys, online charging fails visibly while manual confirmation at the desk
  remains available.
- Vaccine reminders and password recovery require real SMTP (`MAIL_*`). Without SMTP configured,
  password recovery fails visibly rather than pretending delivery.
- Fictional sample data (`Clínica Horizonte Vet`) loads only when `SEED_DEMO=1` is explicitly set
  and is never enabled by default in production.

## Stack

- **Laravel 12 + PHP 8.4+**: Eloquent, role policies, database queue & scheduler, Pint, PHPUnit on
  in-memory SQLite.
- **Inertia + React + TypeScript**: custom UI controls only (modal, drawer, combobox, segmented
  control, date/time picker, file/photo upload, custom tooltips & disclosures), `lucide-react`
  icons, `Radio Canada Big Variable` self-hosted via `@fontsource-variable/radio-canada-big`,
  embedded `flag-icons` language picker (`pt-BR`, `en`, `es`).

## Run locally

```bash
composer install
npm ci
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
npm run build
php artisan serve          # http://127.0.0.1:8000
php artisan queue:work     # vaccine reminder email queue
php artisan schedule:work  # daily reminder sweep at 08:00
```

Demo seed (screenshots and tests only): `SEED_DEMO=1 php artisan migrate:fresh --seed`.

Docker: `docker compose up --build` (app + queue + scheduler with SQLite volume).

## Environment & production

| Variable | Purpose |
|---|---|
| `DB_CONNECTION`, `DB_DATABASE` | SQLite file (default) or another Laravel database |
| `SESSION_SECURE_COOKIE` | Set `true` behind HTTPS in production |
| `MAIL_*` | Real SMTP for password recovery and vaccine reminders |
| `PAYMENT_PROVIDER` | `pix`, `stripe` or `mercadopago` |
| `PIX_KEY`, `PIX_RECEIVER_NAME`, `PIX_RECEIVER_CITY`, `PIX_WEBHOOK_SECRET` | Local EMV BR Code Pix + HMAC signed webhook |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe Checkout (1–12x) + signed webhook |
| `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET` | Mercado Pago Checkout + signed webhook |
| `SEED_DEMO` | Leave empty in production; `1` enables fictional demo seed |

Webhooks: `POST /webhooks/pix`, `/webhooks/stripe`, `/webhooks/mercadopago` (signature-verified and
idempotent by provider reference).

## Ecosystem

Vunara works standalone and connects cleanly when needed: Pix billing reconciliation with **Iltro**,
pet-parent lead tracking with **Ostiva**, WhatsApp reminder flows via **Nuncia** / **Dofri**, and
unified management view in **Gralo**.

## Validation

```bash
vendor/bin/pint --test   # PHP formatting
npm run check            # TypeScript
php artisan test         # PHPUnit (Unit + Feature, SQLite :memory:)
npm run build            # Vite production bundle
npm run test:e2e         # Playwright E2E + axe-core
npm run screenshots      # capturas-depois/ + docs/assets + OG
```

## Media credits

- Landing clinical consultation photograph: *Close-up of a veterinarian examining a maltese dog with
  a stethoscope* by **Nenad Stojkovic**, licensed under **CC BY 2.0**, via Wikimedia Commons.
- Language selector flags: `flag-icons` (MIT, embedded locally).

Decisions: [docs/decisions.md](docs/decisions.md). License: MIT.
