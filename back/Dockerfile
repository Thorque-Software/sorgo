# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# build: compila TypeScript. Necesita devDependencies (tsc, tsc-alias).
# ---------------------------------------------------------------------------
FROM oven/bun:1.4.5-slim AS build
WORKDIR /app

COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile

COPY tsconfig.json ./
COPY src/ src/
COPY seeders/ seeders/
RUN bun run build

# ---------------------------------------------------------------------------
# deps: sólo dependencias de producción, sin devDependencies.
# ---------------------------------------------------------------------------
FROM oven/bun:1.4.5-slim AS deps
WORKDIR /app

COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile --production

# ---------------------------------------------------------------------------
# runtime: imagen final sin toolchain: dist + prod deps. Sigue en Node porque
# el onebox corre `node dist/src/db/migrate.js` sobre esta imagen.
# ---------------------------------------------------------------------------
FROM node:24-bookworm-slim AS runtime
WORKDIR /app

ENV NODE_ENV=prod \
    TZ=America/Buenos_Aires

RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends tzdata; \
    ln -snf /usr/share/zoneinfo/$TZ /etc/localtime; \
    echo "$TZ" > /etc/timezone; \
    rm -rf /var/lib/apt/lists/*

COPY --from=deps  --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
# El proceso corre como `node`: necesita un directorio escribible para los
# documentos subidos y para los archivos ficticios del seeder.
RUN mkdir -p /app/files/documents && chown -R node:node /app/files
# Migraciones versionadas: permiten correr `node dist/src/db/migrate.js` como
# job puntual de deploy sin volver a construir la imagen.
COPY --chown=node:node db/migrations ./db/migrations

USER node
EXPOSE 3000
CMD ["node", "dist/src/index.js"]
