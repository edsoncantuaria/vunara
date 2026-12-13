# Zunna

Gestión de clínica veterinaria y tienda de mascotas en una sola historia clínica: agenda de la
semana, historia de cada mascota con foto, raza, peso y alergias, evolución registrada, receta
imprimible, exámenes adjuntos, recordatorio de vacuna al tutor por correo, jaulas de internación
controladas, baño y peluquería agendados, tienda con control de stock y factura entera o parcial
(1–12 cuotas) vía Pix, Stripe o Mercado Pago, con recibo para el tutor.

![Landing de Zunna como historia clínica abierta sobre campo ladrillo profundo con pestañas laterales verticales, agenda de hoy y sello de vacuna](docs/assets/landing-1440.png)
![Agenda del día con foto de la mascota en las citas y vacunas por vencer](docs/assets/agenda-1440.png)
![Historia clínica con alergias, vacunas, evoluciones y receta](docs/assets/prontuario-1440.png)
![Tienda con fotos de producto, stock y punto de venta](docs/assets/petshop-1440.png)

English: [README.md](README.md) · Português: [README.pt-BR.md](README.pt-BR.md)

## Stack

- **Laravel 12 + PHP 8.4+**: Eloquent, policies (dueño / veterinario / recepción), cola en base de
  datos para el recordatorio de vacunas, scheduler diario, Pint y PHPUnit con SQLite en memoria
- **Inertia + React + TypeScript**, componentes propios (modal, aviso, selector, calendario y foto)
- **SQLite** en desarrollo y pruebas; Nunito Sans; interfaz en pt-BR, inglés y español

## Ejecutar

```bash
composer install
npm ci
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
npm run build
php artisan serve
php artisan queue:work
php artisan schedule:work
```

Docker: `docker compose up --build`. Configuración por variables de entorno: ver la tabla en el
[README en inglés](README.md). Decisiones: [docs/decisions.md](docs/decisions.md). Licencia: MIT.
