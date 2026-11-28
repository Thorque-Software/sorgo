# Front

React 19 + Vite + TypeScript 7. Lo sirve nginx en los entornos (ver `Dockerfile`
y `nginx.conf`).

```bash
cp .env.example .env   # VITE_API_URL apunta a la API local
bun install
bun run dev            # servidor de desarrollo
bun run build          # tsc -b + vite build
bun run lint           # oxlint
```

`VITE_API_URL` se hornea en el build: en los entornos entra como build-arg.

Las reglas de estilo del front están en `CLAUDE.md`. El sistema de diseño vive
en `src/design-system/` y se importa siempre desde su barrel.
