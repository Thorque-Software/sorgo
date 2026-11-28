# Sistema de diseño de Sorgo

Mundo visual **Ruta Nacional**. Las decisiones de diseño (color, tipografía, layout, cortes responsive, reglas) están en `/DESIGN.md` en la raíz. Este archivo es el índice del código.

Ver todo funcionando: `bun run dev` en `front/` y abrí `/sistema`.

## Estructura

- `styles.css`: punto de entrada. Declara `@layer ui-sdk` antes que nada y después importa los tokens.
- `tokens/`: `colors.css` (rampas `ruta`, `senal`, `servicio`, `asfalto`, tonos de estado + alias semánticos), `typography.css`, `fonts.css`, `spacing.css`, `radius.css`, `elevation.css`, `motion.css`, `base.css` (reset).
- `assets/icons/`: SVG de Lucide; se usan siempre con `Icon`.
- `components/`: cada componente es un `.tsx` con su contrato de props tipado + un `.prompt.md` (cuándo usarlo). Los estados que un estilo inline no puede escribir (`:hover`, `:active`, `@media`) van en un `.css` al lado: `core/controls.css` para Button, IconButton e Input; `Dialog.css`, `Toast.css`, `SidebarNav.css`, `Topbar.css`, `SessionUser.css`.
- `index.ts`: el barrel. La app importa sólo desde acá.

## Componentes

| Grupo | Componentes |
|---|---|
| `core/` | `Avatar`, `Badge`, `BrandLockup`, `Button`, `Card`, `Icon`, `IconButton` |
| `forms/` | `Field`, `Input`, `PasswordField`, `Select`, `DatePicker`, `TimePicker`, `Checkbox`, `Switch`, `SegmentedControl` |
| `ui/` | Primitivas de shadcn/ui (Radix): `select`, `popover`, `calendar`, `checkbox`. Internas: la app no las importa, las usan los componentes de `forms/` |
| `data/` | `EmptyState`, `Table`, `CalendarMonth` (mes de lunes a domingo con contenido por día, flechas del teclado y tabindex itinerante) |
| `feedback/` | `Alert`, `Dialog`, `Toast` |
| `navigation/` | `SessionUser`, `SidebarNav`, `Topbar` |
| `route/` | `RouteSign`, `KmPosts`, `RoadNotice`: el movimiento de firma del viaje |

`Select`, `TimePicker`, `DatePicker` y `Checkbox` están armados sobre las primitivas de shadcn en `components/ui/` (Radix y react-day-picker), pintadas por `ui/ui.css` con los tokens. Para sumar otra: `bunx shadcn@latest add <nombre>` en `front/` (lee `components.json`, la escribe en `components/ui/`), después cambiar sus íconos de lucide-react por `Icon` y su aspecto a CSS con tokens: sin preflight, un `<button>` trae el fondo gris del navegador y el CSS sin capa de `base.css` les gana a sus clases. `Dialog` usa `@ui-sdk/react/dialog` (trampa de foco, Escape, bloqueo de scroll, devolución del foco). El menú de cuenta del layout (`src/layout/AccountMenu.tsx`) usa `@ui-sdk/react/menu` directo. El resto son componentes React propios.

## Tailwind

`src/tailwind.css` carga Tailwind v4 sin preflight (el reset es `tokens/base.css`) y sin la paleta de Tailwind: sólo existen los colores de la marca (`bg-ruta-700`, `bg-surface-card`, `text-text-muted`). Tamaños de texto, radios y sombras también salen de los tokens.

Los utilities viven en una capa, y el CSS de los componentes no tiene capa: el componente siempre gana. Usá utilities para armar la pantalla alrededor de los componentes (`flex`, `gap-4`, `md:`), nunca para pisar un componente; para eso se agrega una prop. `gap-4` equivale a `--space-4`, y los cortes `sm` (640 px) y `md` (768 px) coinciden con los del Dialog y la navegación.

## Responsive

- Menos de 768 px: `SidebarNav` pasa a barra de pestañas al pie (64 px + inset inferior). Entran hasta cinco destinos.
- Desde 768 px: barra lateral fija de 248 px.
- Hasta 640 px: `Dialog` se abre como hoja desde abajo, con los botones del pie apilados.
- Teléfono o puntero grueso: los controles miden 44 px (`--height-control`) y el texto de los campos sube a 16 px para que iOS no haga zoom.
- Bordes de pantalla: `--safe-top`, `--safe-bottom` y compañía valen porque `index.html` pone `viewport-fit=cover`. Todo elemento fijo nuevo contra un borde suma el inset que le toca.
