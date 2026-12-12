# Contributing

1. Fork and create a branch.
2. `composer install && npm ci && cp .env.example .env && php artisan key:generate`
3. Keep `vendor/bin/pint --test`, `npm run check`, `php artisan test` and `npm run test:e2e` green.
4. Small, descriptive commits. No secrets in the repo.
