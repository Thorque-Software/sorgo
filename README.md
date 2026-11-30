# Template

Punto de partida de los proyectos de Thorque: el módulo de usuario (registro,
login con JWT, perfil y edición del email) y todo lo necesario para desplegar
en el onebox. Los proyectos nuevos se crean desde acá con Thorque Hub
(Infra › Proyectos › Completar).

- `back/`: API (Express + Drizzle + Postgres). Ver `back/ARCHITECTURE.md`
  para la estructura de un módulo.
- `front/`: React + Vite, con el sistema de diseño en `front/src/design-system/`.
  En los entornos lo sirve nginx.

## Endpoints

| Método | Ruta | Auth |
|---|---|---|
| POST | `/user/register` | no |
| POST | `/user/login` | no |
| GET | `/user` | sí |
| PUT | `/user` | sí |
| POST | `/documents` | sí |
| GET | `/documents` | sí |
| GET | `/documents/:id` | sí |
| POST | `/documents/:id/validate` | sí |
| POST | `/documents/:id/review` | sí |
| GET | `/documents/:id/files/:index` | sí |
| GET | `/choferes` | sí (transporte) |
| GET | `/choferes/:id` | sí (transporte) |
| POST | `/choferes` | sí (transporte) |

## Documentación de la API (Bruno)

La colección está en `back/docs/` y se abre con Bruno (`Open Collection`).
Incluye los requests de Auth y Documents, el environment `local` y variables
de colección como `token` y `documentId`.

**Todo endpoint nuevo tiene que agregar su request en `back/docs/<Módulo>/`.**
Un PR sin la request correspondiente se considera incompleto. La guía para
sumar endpoints, bodies, archivos y scripts está en
[`back/docs/README.md`](back/docs/README.md).

## Correrlo en local

```bash
cp back/.env.example back/.env
cp front/.env.example front/.env
ln -s back/.env .env            # docker compose lee el .env de la raíz

docker --context kiri compose up -d postgresdb   # local: Docker de Kiri (WSL2)
bun run setup        # instala la raíz, back/ y front/
cd back && bun run db:migrate:run && bun run seed && bun run dev
cd front && bun run dev
```

En local los contenedores corren en Kiri (`docker --context kiri ...`, o
`docker context use kiri` una vez). Kiri tiene que estar levantado. Docker
Desktop queda sólo para lo que Kiri no soporte.

Se usa [bun](https://bun.com) para instalar y correr scripts, en local y en CI
(nunca npm ni npx). La versión está en el campo `packageManager` de cada
`package.json`. Cada paquete tiene su propio `bun.lock` porque las imágenes
de Docker se construyen con `back/` y `front/` como contexto. El
`package.json` de la raíz no arma workspaces: guarda las herramientas que no
entran en ninguna imagen (oxlint, Flashwright y el TypeScript de la suite e2e)
y los scripts que recorren los dos paquetes.

El seed crea los usuarios de demo `usuario_uno`, `usuario_dos`, `silo_uno`,
`admin_sorgo` y `camionero_uno/dos/tres` (password `seed12345`), más
transportes, choferes, vehículos, viajes, documentos y cargas de OCR de ejemplo.
El login acepta el email o el username.

Para cargar datos en prod sin borrar lo existente:

```bash
NODE_ENV=prod bun seeders/index.ts
# o, dentro de la imagen: node dist/seeders/index.js
```

En prod corre en **modo append**: agrega lo que falta y actualiza las
entidades del seed, sin tocar el resto de la base. Es idempotente, así que se
puede correr varias veces sin duplicar usuarios, viajes ni documentos. Las
cargas OCR del seed se reemplazan por su `publicId` fijo.

`SEED_RESET=true` es la única forma de truncar y recargar todo, y hay que usarlo
a conciencia.

## Tests

Desde la raíz, con el Postgres local levantado:

```bash
bun run lint         # oxlint en todo el repo
bun run typecheck    # tsc 7: e2e, back y front
bun run test         # vitest del back y del front
bun run e2e          # Flashwright en Chromium
bun run check        # todo lo anterior, en ese orden
```

Es `bun run test`, no `bun test`: el segundo es el runner propio de bun y
los tests son de vitest. Los del back recrean la base `<DB_NAME>_test`, la
migran, la seedean y corren vitest.

La suite e2e vive en `e2e/` y usa [Flashwright](https://flashwright.dev), un
fork de Playwright con la misma API (se instala como `@playwright/test`). La
primera vez hace falta el navegador: `bun run e2e:install`. El runner corre en
Node 22.18 o más nuevo. Cada corrida
recrea la base `<DB_NAME>_e2e`, levanta la API en el puerto 3100 y el build
de producción del front en el 5174, así que no choca con `bun run dev`. Los
tests entran con los usuarios del seed (`test.use({ user: "usuario_uno" })`)
y la red externa queda bloqueada: mapas y ruteo no cuentan. Si algo ya ocupa
esos puertos, la corrida falla en vez de reutilizarlo.

## Herramientas

- **TypeScript 7** (`tsc` nativo) en back y front: `bunx tsc --noEmit` en el
  back, `bun run build` (`tsc -b`) en el front. TS 7.0 no trae la API JS de
  TypeScript, así que no se suman herramientas que la importen
  (typescript-eslint, ts-node, madge, eslint-plugin-sonarjs).
- **Lint:** sólo oxlint, una corrida desde la raíz (`bun run lint`). Cada
  paquete tiene su `.oxlintrc.json`; el del back carga las reglas propias de
  `back/oxlint-rules/` como plugin JS y chequea ciclos de imports con
  `import/no-cycle`.
- En local el back corre directo con bun (`bun --watch src/index.ts`). La
  imagen de producción compila con `tsc` y corre en Node 24.

## Commits

El asunto es `TIPO: descripción`, con `TIPO` uno de:

| Tipo | Cuándo |
|---|---|
| `ADD` | funcionalidad, archivo, contenido o dependencia nueva |
| `FIX` | corrige algo roto |
| `REFACTOR` | cambia estructura o versiones sin cambiar comportamiento |
| `DELETE` | saca código, archivos o dependencias |

En mayúsculas, sin scope, en imperativo y sin punto final. Ejemplo:
`FIX: reintentar la conexión a la base al arrancar`. Un tipo por commit.

Para validarlo en local, una vez por clon:

```bash
git config core.hooksPath .githooks
```

El job `commits` de `ci.yml` corre el mismo hook sobre cada commit del PR.
Las ramas no tienen formato obligatorio: un nombre corto que diga qué hace
(`design-system-tokens`, `fix-login-redirect`).

## Ramas y entornos

Cada rama se despliega sola en el onebox (`.github/workflows/deploy.yml`):

| Rama | Stack | Qué levanta |
|---|---|---|
| `dev` | `<proyecto>-dev` | API y base (el front se corre en local contra la API de dev) |
| `staging` | `<proyecto>-staging` | API, base y front |
| `main` | `<proyecto>-prod` | API, base y front |

El workflow construye las imágenes, las sube a GHCR y corre `deploy.sh` y
`migrate.sh` del onebox por SSH. En cada PR, `ci.yml` corre el lint, los tipos,
los tests de los dos paquetes y la suite e2e.

Lo que el workflow necesita lo carga Thorque Hub al crear el proyecto:

- **Variables del repo:** `PROJECT`, `VPS_HOST`, `VPS_USER`, `BASE_DOMAIN`.
- **Secretos del repo:** `VPS_SSH_KEY`, `VPS_SSH_PASSPHRASE`.
- **El `.env` de cada stack** (en el onebox, Infra › Entornos): además de lo
  que genera el onebox, `DB_PASS`, `JWT_SECRET` y `CORS_ORIGIN`.

La API y el front escuchan en el puerto 3000, el que usa el onebox para todos
los stacks.
