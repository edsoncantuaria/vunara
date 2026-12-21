# Vunara

Gestión de clínica veterinaria y tienda de mascotas en el mismo escritorio: agenda por veterinario
con bloqueo de solapamiento, tutores y mascotas con foto, raza, peso y alergias visibles, historia
clínica con evolución y receta imprimible, vacunas con recordatorio por correo en cola, exámenes
PDF/imagen por MIME real, internación por jaula, baño y peluquería, tienda con stock transaccional
y cobro total o parcial (1–12 cuotas) vía Pix BR Code, Stripe o Mercado Pago — con recibo y
respaldo de datos.

![Landing de Vunara con foto real de consulta veterinaria y prueba interactiva del ciclo clínico](docs/assets/landing-1440.png)
![Agenda por veterinario con foto de mascota, alerta de alergias y vacunas por vencer](docs/assets/agenda-1440.png)
![Historia clínica con alergias, vacunas, evolución clínica y receta imprimible](docs/assets/prontuario-1440.png)
![Tienda con foto de producto, control de stock y venta en mostrador](docs/assets/petshop-1440.png)

English: [README.md](README.md) · Português: [README.pt-BR.md](README.pt-BR.md)

## Qué incluye

- **Agenda por veterinario**: agendar, confirmar, reprogramar (revalidando choques del
  veterinario), marcar ausencia, cancelar conservando historial o concluir la cita registrando
  evolución, receta imprimible, factura vinculada y control opcional.
- **Historia clínica, vacunas y exámenes**: alta y edición de tutores y mascotas con fotos
  validadas por magic bytes; alergias visibles en agenda, panel lateral y receta; recordatorios
  diarios de vacunas por correo (`vunara:vaccine-reminders` a las 08:00); exámenes PDF o imagen por
  MIME real.
- **Internación y estética**: bloqueo de jaula ocupada hasta el alta; agenda de baño y peluquería.
- **Tienda y cobros**: alta y edición de productos con foto y stock; venta con descuento atómico de
  stock y factura automática; cobro total o parcial (1–12 cuotas) por Pix BR Code, Stripe o Mercado
  Pago con webhook firmado e idempotente, confirmación manual, cancelación de factura preservando
  pagos realizados y recibo imprimible.
- **Roles y exportación**: políticas para dueño(a), veterinario(a) y recepción con aislamiento entre
  clínicas; reportes CSV y respaldo completo en JSON.

## Límites claros

- Los proveedores de pago (`pix`, `stripe`, `mercadopago`) requieren credenciales reales por
  variables de entorno. Sin clave configurada, el cobro en línea falla de forma visible y la
  confirmación manual sigue disponible.
- Recordatorios de vacunas y recuperación de contraseña requieren SMTP real (`MAIL_*`); sin SMTP,
  el envío falla de forma visible sin simular éxito.
- Los datos ficticios (`Clínica Horizonte Vet`) solo se cargan con `SEED_DEMO=1`, nunca por defecto
  en producción.

## Ejecutar localmente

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

Docker: `docker compose up --build`. Configuración de variables y validación en el
[README en inglés](README.md).

## Crédito de imagen

- Foto clínica de la landing: *Close-up of a veterinarian examining a maltese dog with a
  stethoscope*, por **Nenad Stojkovic**, licencia **CC BY 2.0**, vía Wikimedia Commons.
- Banderas del selector de idioma: `flag-icons` (MIT, embebidas localmente).

Decisiones: [docs/decisions.md](docs/decisions.md). Licencia: MIT.
