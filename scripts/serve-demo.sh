#!/bin/bash
# Demo server for e2e/screenshots: throwaway SQLite with fictional seed.
set -e
cd "$(dirname "$0")/.."
export DB_CONNECTION=sqlite
export DB_DATABASE="$PWD/database/demo.sqlite"
export SEED_DEMO=1
export QUEUE_CONNECTION=sync
export MAIL_MAILER=array
export SESSION_DRIVER=file
rm -f database/demo.sqlite
touch database/demo.sqlite
php artisan migrate --force --seed >/dev/null
php artisan storage:link >/dev/null 2>&1 || true
PORT="${PORT:-8791}"
exec php artisan serve --host=127.0.0.1 --port="$PORT"
