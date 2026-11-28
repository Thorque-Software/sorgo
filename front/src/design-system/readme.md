# Sistema de diseño de Sorgo

Mundo visual **Ruta Nacional**. Las decisiones de diseño (color, tipografía, movimiento de firma, reglas) están en `/DESIGN.md` en la raíz. Este archivo es el índice del código.

Ver todo funcionando: `bun run dev` en `front/` y abrí `/sistema`.

## Estructura

- `styles.css`: punto de entrada, sólo `@import` de los tokens.
- `tokens/`: `colors.css` (rampas `ruta`, `senal`, `servicio`, `asfalto` + alias semánticos), `typography.css`, `fonts.css`, `spacing.css`, `radius.css`, `elevation.css`, `motion.css`, `base.css`.
- `assets/icons/`: SVG de Lucide; se usan siempre con `Icon`.
- `components/`: cada componente es `.jsx` + `.d.ts` (contrato de props) + `.prompt.md` (cuándo usarlo).
- `index.ts`: el barrel. La app importa sólo desde acá.

## Componentes

| Grupo | Componentes |
|---|---|
| `core/` | `Avatar`, `Badge`, `BrandLockup`, `Button`, `Card`, `Icon`, `IconButton`, `LikeButton`, `Skeleton` |
| `forms/` | `Checkbox`, `Combobox`, `Field`, `Input`, `PasswordField`, `PhotoUpload`, `Radio`, `SegmentedControl`, `Select`, `Switch`, `Textarea` |
| `data/` | `EmptyState`, `Pagination`, `Table` |
| `feedback/` | `Alert`, `Dialog`, `Toast`, `Tooltip` |
| `navigation/` | `Breadcrumb`, `SessionUser`, `SidebarNav`, `Tabs`, `Topbar` |
| `route/` | `RouteSign`, `KmPosts`, `RoadNotice`: el movimiento de firma del viaje |
