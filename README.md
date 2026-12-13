# Zunna

Veterinary clinic and pet shop management in one medical record: book the week, open each pet's
record with photo, breed, weight and allergies, write progress notes, print prescriptions, attach
exams, send vaccine reminders by email to pet parents, manage kennels for hospitalized pets, run bath
& grooming, sell from the pet shop with stock control, and charge invoices in full or in part
(1–12 installments) via Pix, Stripe or Mercado Pago — with a receipt for the pet parent.

![Zunna landing as an open veterinary record on a deep brick field with vertical folder tabs, today's schedule and vaccine stamp](docs/assets/landing-1440.png)
![Day schedule with pet photos, appointments and vaccines due](docs/assets/agenda-1440.png)
![Pet medical record with allergies, vaccines, progress notes and prescription](docs/assets/prontuario-1440.png)
![Pet shop with product photos, stock and point of sale](docs/assets/petshop-1440.png)

Português: [README.pt-BR.md](README.pt-BR.md) · Español: [README.es.md](README.es.md)

## Stack

- **Laravel 12 + PHP 8.4+**: Eloquent models/relations, policies (owner / veterinarian / front desk),
  database queue for vaccine-reminder email, scheduler for the daily reminder sweep, Pint, PHPUnit
  feature tests on in-memory SQLite
- **Inertia + React + TypeScript** front end, own components only (modal, toast, select, calendar,
  photo field — no native browser UI)
- **SQLite** in development and tests; Nunito Sans, self-hosted; interface in pt-BR,
  English and Spanish

## Run

```bash
composer install
npm ci
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
npm run build
php artisan serve          # http://127.0.0.1:8000
php artisan queue:work     # vaccine reminder email
php artisan schedule:work  # daily reminder sweep at 08:00
```

First use: create the clinic-owner account, register pet parents and pets (with photos), then book
the week. Add veterinarians and front-desk staff from "Clinic" — front desk books and sells,
veterinarians write medical records, the owner sees reports and settings.

For screenshots and tests only, `SEED_DEMO=1 php artisan migrate:fresh --seed` loads clearly
fictional sample data (Clínica Horizonte Vet). It is never on by default.

Docker: `docker compose up --build` (app + queue + scheduler, SQLite volume).

## Configuration (environment)

| Variable | Purpose |
|---|---|
| `DB_CONNECTION`, `DB_DATABASE` | SQLite file (default) or another Laravel database |
| `MAIL_*` | Real SMTP for password recovery and vaccine reminders; without it, recovery fails visibly |
| `PAYMENT_PROVIDER` | `pix`, `stripe` or `mercadopago` |
| `PIX_KEY`, `PIX_RECEIVER_NAME`, `PIX_RECEIVER_CITY`, `PIX_WEBHOOK_SECRET` | Pix copia-e-cola (BR Code) generated locally + HMAC webhook from the PSP |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe Checkout (card installments) + signed webhook |
| `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET` | Mercado Pago checkout + signed webhook |

Webhooks: `POST /webhooks/pix`, `/webhooks/stripe`, `/webhooks/mercadopago` — all signature-verified
before any payment settles. Partial payments keep the remaining balance open; the desk can also
confirm receipt manually (cash, Pix in the clinic account, card terminal) and print the receipt.

## How it works

- Photos (clinic, tutor, pet, product) are validated by magic bytes, never by filename; exams accept
  PDF or image by real MIME type.
- Booking the same veterinarian at overlapping times is refused; a kennel cannot hold two admitted pets.
- Sales decrement stock inside a transaction and open the invoice to charge.
- Vaccine reminders are queued jobs dispatched by the scheduler (`zunna:vaccine-reminders`, daily 08:00).
- Reports export invoices, appointments and vaccines as CSV (owner/veterinarian only).

## Develop and verify

```bash
vendor/bin/pint --test   # formatting
npm run check            # TypeScript
php artisan test         # PHPUnit (Unit + Feature, SQLite :memory:)
npm run test:e2e         # Playwright flows (demo seed, own server)
npm run screenshots      # capturas/ at 1440 and 390 + docs/assets
```

Decisions: [docs/decisions.md](docs/decisions.md). License: MIT.
