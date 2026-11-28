# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# build: Vite compila el bundle. VITE_API_URL se hornea en build time (Vite
# sólo expone lo que empieza con VITE_), por eso entra como build-arg y no
# como variable de entorno del contenedor.
# ---------------------------------------------------------------------------
FROM oven/bun:1.4.5-slim AS build
WORKDIR /app

COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile

COPY . .

ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN bun run build

# ---------------------------------------------------------------------------
# runtime: nginx sirviendo estáticos (fallback de SPA y cache de assets, ver
# nginx.conf). La imagen oficial ya arranca nginx en foreground.
# ---------------------------------------------------------------------------
FROM nginx:1.30-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 3000
