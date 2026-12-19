#!/usr/bin/env bash
# Crea una base temporal en un Postgres local, aplica el esquema y corre las pruebas.
# Uso: supabase/tests/correr.sh   (necesita psql y permisos para createdb)
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=ganado_prueba_$$
createdb "$DB"
trap 'dropdb "$DB"' EXIT
psql -v ON_ERROR_STOP=1 -q -d "$DB" \
  -f supabase/tests/stub_supabase.sql \
  -f supabase/migrations/20261219000000_esquema_inicial.sql \
  -f supabase/seed.sql
psql -q -d "$DB" -f supabase/tests/permisos_y_reglas.sql
