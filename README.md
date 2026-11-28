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

La colección de Bruno está en `back/docs/`.

## Correrlo en local

```bash
cp back/.env.example back/.env
cp front/.env.example front/.env
ln -s back/.env .env            # docker compose lee el .env de la raíz

docker compose up -d postgresdb
cd back && npm install && npm run db:migrate:run && npm run seed && npm run dev
cd front && npm install && npm run dev
```

El seed crea `usuario_uno` y `usuario_dos` (password `seed12345`).

## Tests

```bash
cd back && npm test
```

Recrea la base `<DB_NAME>_test`, la migra, la seedea y corre vitest.

## Ramas y entornos

Cada rama se despliega sola en el onebox (`.github/workflows/deploy.yml`):

| Rama | Stack | Qué levanta |
|---|---|---|
| `dev` | `<proyecto>-dev` | API y base (el front se corre en local contra la API de dev) |
| `staging` | `<proyecto>-staging` | API, base y front |
| `main` | `<proyecto>-prod` | API, base y front |

El workflow construye las imágenes, las sube a GHCR y corre `deploy.sh` y
`migrate.sh` del onebox por SSH. En cada PR, `ci.yml` corre el lint, los tipos
y los tests del back, y compila el front.

Lo que el workflow necesita lo carga Thorque Hub al crear el proyecto:

- **Variables del repo:** `PROJECT`, `VPS_HOST`, `VPS_USER`, `BASE_DOMAIN`.
- **Secretos del repo:** `VPS_SSH_KEY`, `VPS_SSH_PASSPHRASE`.
- **El `.env` de cada stack** (en el onebox, Infra › Entornos): además de lo
  que genera el onebox, `DB_PASS`, `JWT_SECRET` y `CORS_ORIGIN`.

La API y el front escuchan en el puerto 3000, el que usa el onebox para todos
los stacks.
