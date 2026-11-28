#!/usr/bin/env bash
# Dropea y recrea la DB de test, la migra y la seedea. Los tests corren
# siempre contra estos mismos datos (ver seeders/data.ts: todo determinístico
# por índice) — nada de crear/borrar datos ad-hoc dentro de un test.
set -euo pipefail

cd "$(dirname "$0")/.."

# Mismas credenciales que .env, sólo cambia el nombre de la DB.
set -a
source .env
set +a

export TEST_DB_NAME="${TEST_DB_NAME:-${DB_NAME}_test}"

echo "Recreando $TEST_DB_NAME..."
# Con Bun.sql en vez de dropdb/createdb: no hace falta tener psql instalado.
# WITH (FORCE) corta cualquier conexión colgada de una corrida anterior: sin
# esto, una conexión zombie puede sobrevivir al reset y seguir escribiendo
# contra la base recién creada.
bun -e '
const sql = new Bun.SQL({ hostname: process.env.DB_HOST, port: Number(process.env.DB_PORT), username: process.env.DB_USER, password: process.env.DB_PASS, database: "postgres" });
const name = sql(process.env.TEST_DB_NAME);
await sql`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`;
await sql`CREATE DATABASE ${name}`;
await sql.close();
'

echo "Migrando..."
DB_NAME="$TEST_DB_NAME" bunx drizzle-kit migrate

echo "Seedeando..."
DB_NAME="$TEST_DB_NAME" bun seeders/index.ts

echo "Listo: $TEST_DB_NAME con datos de seed."
