# Reglas de estilo

## Inyección de dependencias 
Inyección de dependencias > herencia.
Preferir funciones/objetos que reciban sus dependencias como parámetros antes
que jerarquías de clases con lógica compartida por herencia.

## DRY 
No duplicar lógica. Si algo se repite, se extrae a una función/helper compartido.

## Comentarios y documentación 
Solo explican el *por qué*, nunca el *qué*. Lo que hace una función tiene que
quedar claro con su nombre (y el de sus parámetros/variables). Si hace falta un
comentario para entender qué hace el código, el problema es el nombre o la
estructura, no la falta de comentario.

## Una función, una responsabilidad
Si una función hace más de una cosa, se separa en funciones más chicas, cada
una con un nombre que refleje su responsabilidad. No crear wrappers/indirección
que no agreguen lógica (ver ejemplo: no envolver `builder.update()` en una
función `update` que solo lo reenvía).

## Evitar try catch
evitar el uso de try catch inecesario.

# Herramientas

- bun en local y en CI: `bun install`, `bun run <script>`, `bunx <tool>`. Nunca
  npm ni npx. Los tests se corren con `bun run test` (vitest), no con
  `bun test`. Desde la raíz: `bun run lint`, `typecheck`, `test`, `e2e` y
  `check` (todo).
- E2E con Flashwright (alias de `@playwright/test`) en `e2e/`. Sin
  reintentos: un test inestable se arregla, no se reintenta.
- TypeScript 7 (`tsc` nativo) en back y front. TS 7.0 no expone la API JS de
  TypeScript: no agregar herramientas que importen `typescript` como librería
  (typescript-eslint, ts-node, madge, eslint-plugin-sonarjs).
- Lint sólo con oxlint, una corrida desde la raíz.
- Contenedores locales: contexto de Docker `kiri` (`docker --context kiri ...`).
  Docker Desktop sólo como respaldo.

# Commits

Asunto `TIPO: descripción`, con TIPO exactamente uno de `ADD`, `FIX`,
`REFACTOR` o `DELETE` (mayúsculas, sin scope, imperativo, sin punto final).
Nunca prefijos de Conventional Commits (`feat:`, `fix(x):`). Detalle y hook en
el README. Ramas: nombre corto que diga qué hace, sin formato obligatorio.

# Diseño

Todo trabajo de UI (sistema de diseño, pantallas, componentes) usa las skills
`impeccable` y `design-taste-frontend`. La copia de la interfaz y los docs
pasan por `stop-slop` y `unslop`.
