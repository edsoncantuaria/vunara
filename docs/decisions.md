# Decisions

- **Laravel 12 + Inertia + React/TypeScript**: the queue's Laravel showcase — Eloquent models and relations, policies per role, database queue for vaccine reminders, scheduler for the daily reminder sweep, PHPUnit feature tests on in-memory SQLite, Pint as the formatter.
- **One clinic per account, staff inside it**: owner registers the clinic; vet and front-desk users belong to the same clinic. Every query is scoped by `clinic_id` and medical records require the `treat` policy ability.
- **Photos checked by magic bytes** (`finfo` + `getimagesize`), never by client filename; exams accept PDF or image by real MIME.
- **Payments by env provider** (Pix BR Code generated locally, Stripe Checkout, Mercado Pago preferences), partial amounts and 1–12 installments; webhooks verify signatures before settling. Without credentials the charge fails visibly — no stub default.
- **Mail by real SMTP env**; password recovery and vaccine reminders fail visibly without it. Fictional demo data only behind `SEED_DEMO=1`.
- **Identity**: deep brick-red field (#6E0F14, hue 0) on the landing and record tabs, dense neutral app with brick as contained accent; medical-record side tabs become the mobile bottom bar; Nunito Sans as the single family.
