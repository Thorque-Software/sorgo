---
name: Sorgo
description: Grain trucks reach the silo on time and with valid papers; the interface reads like Argentine highway signage.
world: ruta-nacional
colors:
  sign-green: "#0B5E3B"
  route-green: "#0B6A40"
  route-green-deep: "#083A26"
  route-green-soft: "#EAF4EE"
  warning-yellow: "#F5C400"
  warning-yellow-soft: "#FFF9DB"
  service-blue: "#1F57A8"
  service-blue-soft: "#E8F0FA"
  error-red: "#B3261E"
  error-red-soft: "#FBE4E2"
  sign-white: "#FFFFFF"
  asphalt-page: "#F2F3F1"
  asphalt-sunken: "#E6E8E5"
  hairline: "#D5D8D4"
  border-default: "#BCC0BB"
  text-subtle: "#6F746E"
  text-muted: "#545852"
  ink: "#111311"
typography:
  display:
    fontFamily: "Barlow Semi Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(44px, 4vw + 30px, 64px)"
    fontWeight: 800
    lineHeight: 0.9
  headline:
    fontFamily: "Barlow Semi Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(28px, 1.8vw + 21px, 36px)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Barlow Semi Condensed, Arial Narrow, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Barlow, Helvetica Neue, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum"
  label:
    fontFamily: "Barlow, Helvetica Neue, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.01em"
  code:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.92em"
    fontWeight: 400
rounded:
  xs: "3px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "16": "64px"
components:
  button-primary:
    backgroundColor: "{colors.route-green}"
    textColor: "{colors.sign-white}"
    rounded: "{rounded.sm}"
    height: "38px"
    padding: "0 14px"
  button-primary-hover:
    backgroundColor: "{colors.sign-green}"
  button-accent:
    backgroundColor: "{colors.warning-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "38px"
  button-secondary:
    backgroundColor: "{colors.sign-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "38px"
  input:
    backgroundColor: "{colors.sign-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "38px"
    padding: "0 10px"
  select-panel:
    backgroundColor: "{colors.sign-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  calendar-day-selected:
    backgroundColor: "{colors.route-green}"
    textColor: "{colors.sign-white}"
    rounded: "{rounded.sm}"
  checkbox-checked:
    backgroundColor: "{colors.route-green}"
    textColor: "{colors.sign-white}"
    rounded: "{rounded.xs}"
  card:
    backgroundColor: "{colors.sign-white}"
    rounded: "{rounded.md}"
    padding: "20px"
  nav-item-active:
    backgroundColor: "{colors.warning-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "44px"
  route-sign:
    backgroundColor: "{colors.sign-green}"
    textColor: "{colors.sign-white}"
    rounded: "{rounded.lg}"
  road-notice:
    backgroundColor: "{colors.warning-yellow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
  toast:
    backgroundColor: "{colors.route-green-deep}"
    textColor: "{colors.asphalt-page}"
    rounded: "{rounded.md}"
---

# Design System: Sorgo

## Overview

**Creative North Star: "Ruta Nacional"**

Sorgo borrows the road signage a truck driver reads all day on Argentine highways: Vialidad Nacional's green direction signs, yellow warning signs, blue service signs and white km posts. The world supplies type, palette, density and one signature move. Layout, navigation and controls stay standard web patterns, so a driver who knows any Android app knows where to tap.

Design for the camionero first. He holds an Android phone in the cab or at the acopio gate, often in direct sun and often with one hand. The theme is light, contrast stays high and touch targets reach 44 px. Transporte staff use the same system on a desktop, where the sidebar and denser controls appear.

Tokens live in `front/src/design-system/tokens/`, components in `front/src/design-system/components/`, and the barrel `front/src/design-system/index.ts` lists what the app may import. Open `/sistema` on the dev server to see the specimen and a sample driver screen.

**Key Characteristics:**
- Green, yellow and blue keep the meaning they have on the road: route and brand, warning, service.
- Barlow Semi Condensed for anything read at a glance, Barlow for reading.
- One signature component per kind on a screen: RouteSign, KmPosts, RoadNotice.
- Phone layout first: bottom tab bar, bottom sheets, safe-area insets.

## Colors

Four ramps from `tokens/colors.css` (`ruta`, `senal`, `servicio`, `asfalto`), plus status hues (`exito`, `aviso`, `error`, `info`). Components reach them through semantic aliases (`--surface-*`, `--text-*`, `--border-*`, `--focus-ring`) or the ramp steps, never through raw hex.

### Primary
- **Sign Green** (`--ruta-700`): the sidebar and tab bar, RouteSign, links, the brand surface, the browser `theme-color`.
- **Route Green** (`--ruta-600`): the primary Button fill and brand icons. Hover moves to Sign Green, press to `--ruta-800`.
- **Route Green Deep** (`--ruta-900`): the Toast surface.
- **Route Green Soft** (`--ruta-50`): selected rows, the brand Badge, the EmptyState icon disc.

### Secondary
- **Warning Yellow** (`--senal-400`): RoadNotice, the accent Button, the active nav item. Ink (`--asfalto-900`) goes on top of it at 11.4:1.
- **Warning Yellow Soft** (`--senal-50`): the accent Badge.

### Tertiary
- **Service Blue** (`--servicio-600`): information Alerts and RouteSign's `servicio` tone for acopio and service facts.

### Status
- **Error Red** (`--error-600`): danger Button, field errors, error Badge and Alert. Soft fill `--error-100`.
- Success reuses route green (`--exito-600` equals `--ruta-600`); warning text uses `--aviso-600` on `--aviso-100`.

### Neutral
- **Asphalt Page** (`--asfalto-50`): the page background.
- **Sign White** (`--asfalto-0`): cards, inputs, the Topbar.
- **Hairline** (`--asfalto-200`): card, Topbar and divider borders. Inputs use `--asfalto-300`.
- **Muted Text** (`--asfalto-600`): secondary copy, 6.5:1 on the page.
- **Subtle Text** (`--asfalto-500`): hints and placeholders. It reaches 4.8:1 on white and only 4.3:1 on the page, so keep it on white surfaces.
- **Ink** (`--asfalto-900`): body text and the focus outline.

### Named Rules
**The Sign Meaning Rule.** Green means route, brand or "en regla"; yellow means something changes the trip; blue means service information. A colour never borrows another family's meaning.

**The Yellow Is A Surface Rule.** Yellow never appears as text on white. It is a fill with ink on top.

**The No Gradient Rule.** Fills are flat. The only translucent colour is the dialog scrim and the white overlays on the green nav.

## Typography

**Display Font:** Barlow Semi Condensed 500 to 800 (fallback Arial Narrow)
**Body Font:** Barlow 400 to 700 (fallback Helvetica Neue, Arial)
**Code Font:** JetBrains Mono, only for CTG, CUIT and patentes

**Character:** Barlow comes from highway lettering, so headings and the big trip numbers read like a sign; the regular width carries paragraphs and labels.

Google Fonts serves all three (`tokens/fonts.css`). The base is 16 px. The scale runs 11, 12, 14, 16, 18, 20, 24 and 30 px, and the three largest steps scale with the viewport: `--text-3xl` 28 to 36 px, `--text-4xl` 34 to 48 px, `--text-5xl` 44 to 64 px. Under 768 px or on a coarse pointer, `--text-2xs` rises to 12 px, `--text-xs` to 13 px, and text inside fields to 16 px so iOS does not zoom on focus.

### Hierarchy
- **Display** (800, `--text-5xl`, line-height 0.9): the arrival or turno time inside RouteSign. One per screen.
- **Headline** (700, `--text-3xl` for `h1`, `--text-2xl` for `h2`, line-height 1.1): auth screen titles and specimen sections.
- **Title** (600, 18 to 20 px): the Topbar title, Card and Dialog titles, RoadNotice headings.
- **Body** (400, 16 px, line-height 1.45): paragraphs; long text caps at `--width-prose` (66ch).
- **Label** (600, 12 px, 13 px on phones): Field labels and Badge text (Badge uses `--text-2xs`).

### Named Rules
**The Tabular Figures Rule.** `body` sets `font-variant-numeric: tabular-nums` app-wide, so times and km never jitter when they update.

## Layout

The app shell is a flex row: `SidebarNav` then a content column. Each screen renders its own sticky `Topbar` and wraps its body in `PageBody`, a centred column capped at 640 px with 16 px gaps (12 px on phones). The page gutter scales from 16 px at 360 px wide to 32 px at about 960 px (`--gutter-page`). Spacing uses the 4 px scale in `tokens/spacing.css`.

### Responsive cuts
The code uses four cuts. They do not share one breakpoint, so check the right one before you add a rule.

| Cut | What changes |
|---|---|
| `max-width: 640px` | Dialog becomes a bottom sheet, full width, footer buttons stacked full width with the primary on top. Topbar and PageBody use the 20 px narrow gutter. |
| `max-width: 767px` | SidebarNav turns into a bottom tab bar, 64 px tall (`--height-tabbar`) plus the bottom safe-area inset. Icon sits over a one-word label; the active item gets a yellow pill. The brand header, section dividers and session footer hide, so the tab bar holds five items at most. The content column pads its bottom by the same height. |
| `(max-width: 767px), (pointer: coarse)` | Controls grow to 44 px (`--height-control`, `--height-control-sm`), large controls to 48 px. IconButton keeps its visual size and grows an invisible 44 px hit area. Small text and field text grow (see Typography). |
| `max-width: 900px` | The login and register shell stacks: the green brand panel shrinks to a strip and hides the claim. |

From 768 px up the sidebar is fixed, 248 px wide, full height and sticky.

### Touch and safe areas
`index.html` sets `viewport-fit=cover`, so the `--safe-top`, `--safe-right`, `--safe-bottom` and `--safe-left` tokens carry real values. The Topbar adds the top inset (the installed iOS app has a translucent status bar). The tab bar, the Dialog sheet, the account menu sheet and the auth shell add the bottom inset. `--size-touch` is 44 px; the nav items, account trigger, session logout button and toast buttons meet it.

### Tailwind
`front/src/tailwind.css` loads Tailwind v4 theme and utilities with three limits:
- No preflight. `tokens/base.css` does the reset.
- No default palette. `--color-*` resets to the brand ramps and aliases, so `bg-ruta-700`, `bg-surface-card`, `text-text-muted` and `border-border-subtle` work and `bg-blue-500` does not exist. Font, text size, radius and shadow utilities map to the tokens the same way.
- Utilities sit in a cascade layer. `styles.css` declares `@layer ui-sdk` first, and the component CSS files have no layer, so component CSS beats any utility. Components also set inline styles, which beat both.

Use utilities to lay out screens around components (`flex`, `gap-4`, `md:`). Do not use them to restyle a component; extend the component through props instead. Tailwind's spacing step (0.25 rem) matches the token scale, so `gap-4` equals `--space-4`. The `sm` (640 px) and `md` (768 px) breakpoints match the Dialog and nav cuts.

## Elevation & Depth

Surfaces stay close to flat. Cards and secondary Buttons pair a 1 px hairline with a short neutral shadow; inputs pair their border with an inset shadow. Overlays (Dialog, Toast, account menu sheet) use `--shadow-overlay`. Signs (RouteSign, RoadNotice) carry no shadow.

### Shadow Vocabulary
- **Card** (`--shadow-sm`: `0 1px 2px rgba(17,19,17,.08), 0 1px 1px rgba(17,19,17,.04)`): every Card.
- **Control** (`--shadow-xs`: `0 1px 1px rgba(17,19,17,.05)`): the secondary Button.
- **Inset** (`--shadow-inset`: `inset 0 1px 2px rgba(17,19,17,.06)`): Input.
- **Menu** (`--shadow-lg`): the account menu popover.
- **Overlay** (`--shadow-overlay`: `0 18px 48px rgba(17,19,17,.22)`): Dialog, Toast, bottom sheets.

### Named Rules
**The Focus Rule.** Every focusable element shows a 2 px ink outline with a 2 px offset plus a yellow halo (`--ring-focus`, 3 px at 65 %). Inputs swap the outline for a `--ruta-500` border plus the same halo; invalid inputs use a red halo.

## Shapes

Corners stay small and square-ish: 3 px for Badges, 6 px for Buttons, Inputs, IconButtons and nav items, 8 px for Cards, Alerts and Toasts, 10 px for signs and Dialogs, 14 px for the top corners of bottom sheets. Full rounds (999 px) are for Avatars, Badge dots, the EmptyState icon disc and the active tab-bar indicator. Signs draw a 2.5 px inner rule in their text colour, inset 5 px from the edge, like a road panel's border. KmPosts are white posts with rounded tops on a 4 px ink road line.

## Components

Every component is a typed `.tsx` file with a `.prompt.md` usage note, imported only through `index.ts`. Most are plain React with inline styles plus a CSS file for states that inline styles cannot express (`:hover`, `:active`, `@media`). Dialog wraps `@ui-sdk/react/dialog` for focus trap, Escape, scroll lock and focus return. Select, TimePicker, DatePicker and Checkbox sit on shadcn/ui primitives (Radix, react-day-picker) kept in `components/ui/` and painted by `ui/ui.css` with the tokens; the app never imports `ui/` directly. The shadcn theme variables (`primary`, `muted`, `accent`, `border`, `input`, `ring` and the rest) map to the Sorgo tokens in `src/tailwind.css`; `accent` is the neutral hover surface, never the yellow. The layout's account menu uses `@ui-sdk/react/menu` directly, with `presentation="auto"` so it opens as a sheet on small touch screens.

| Group | Components |
|---|---|
| core | Avatar, Badge, BrandLockup, Button, Card, Icon, IconButton |
| data | EmptyState |
| feedback | Alert, Dialog, Toast |
| forms | Field, Input, PasswordField, Select, DatePicker, TimePicker, Checkbox, Switch, SegmentedControl |
| ui (internal) | shadcn/ui primitives on Radix: select, popover, calendar, checkbox |
| navigation | SessionUser, SidebarNav, Topbar |
| route | KmPosts, RoadNotice, RouteSign |

### Buttons
- **Shape:** 6 px corners, 38 px tall on desktop and 44 px on phones; `sm` 30/44 px, `lg` 46/48 px.
- **Primary:** route green fill, white Barlow 600 label. One per view.
- **Accent:** warning yellow with ink, for the one action that changes the trip (avisar demora).
- **Secondary, Ghost, Danger:** white with a hairline and `--shadow-xs`; transparent with green text; error red.
- **States:** hover only on `(hover: hover)` devices, so a tap does not leave a stuck hover. Press scales to 0.97 unless the user asks for reduced motion. `loading` swaps the start icon for a spinner and sets `aria-busy`.

### IconButton
- 26, 32 or 38 px square, ghost, outline or solid. `label` is required and becomes `aria-label` and `title`. On phones an `::after` grows the hit area to 44 px without moving the layout.

### Cards / Containers
- **Corner Style:** 8 px.
- **Background:** sign white on the asphalt page.
- **Border and shadow:** 1 px hairline plus `--shadow-sm`.
- **Internal Padding:** 20 px; the optional header and sunken footer use 16 by 20 px and 12 by 20 px.
- Do not nest Cards; use a divider row inside one Card.

### Inputs / Fields
- **Style:** white fill, `--asfalto-300` border, inset shadow, 6 px corners, optional start icon and mono suffix for units.
- **Focus:** green border plus the yellow halo.
- **Error / Disabled:** red border and red halo on focus; disabled turns sunken grey.
- **Select, TimePicker, DatePicker:** the same white field as Input, with a start icon and, on Select, a chevron. The list or calendar opens in a white panel with a hairline, 8 px corners and `--shadow-lg`, as wide as the field, so on a phone it sits full width under the thumb. List rows and calendar days are `--height-control` (44 px on phones); the hovered row is `--surface-hover`, the chosen one is route-green text with a check. In the calendar, today is a route-green-soft day and the chosen day is filled route green with white text. A focused list row draws the ink outline inside the row, because the yellow halo would be clipped by the panel. DatePicker shows `dd/mm/aaaa` and hands back `yyyy-mm-dd`; Select, DatePicker and TimePicker call `onChange` with `{ target: { value } }`, so they swap in for `<select>` and `<input type="date|time">` without touching the handler.
- **Checkbox and Switch:** a 20 px box with 3 px corners, white with the strong hairline, route green with a white check when on. The whole label is the 44 px hit area. Switch draws the focus outline on its track. Number inputs hide the browser spinners.
- Field wraps every control with a 12 px semibold label, a red asterisk for required, and a hint that the error replaces. PasswordField adds a show/hide IconButton as tall as the control.

### Navigation
- **SidebarNav:** sign-green column with the white BrandLockup, Barlow Semi Condensed 18 px items at 44 px, uppercase section dividers and a `SessionUser` footer. The active item is warning yellow with ink. Items with `href` render real links and set `aria-current="page"`. Under 768 px it becomes the bottom tab bar described in Layout.
- **Topbar:** sticky, white, hairline bottom, 60 px plus the top inset. The title truncates before the actions shrink. `onBack` adds a back chevron, the main way back on a phone. `user` holds the account menu.

### Dialog
Centred, up to 520 px wide (`width` prop), 10 px corners, overlay shadow, a green-tinted scrim with a 2 px blur. The body scrolls between a fixed header and footer. Under 640 px it slides up as a bottom sheet capped at 90 dvh. Without `onClose` it cannot be dismissed.

### Toast and Alert
Toast is a dark green bar with 8 px corners, at least 44 px tall, for a completed action, with an optional action and close button. Alert is an in-page tinted box (info blue, success green, warning, error red) with a matching icon; use it for errors the user has to fix.

### Signature: RouteSign, KmPosts, RoadNotice
- **RouteSign:** green panel (or blue `servicio`) with destination and km in 24 px Barlow Semi Condensed, the arrival time at display size, and a detail line. The main trip fact on a screen.
- **KmPosts:** trip progress as km posts on a road line, posts already passed filled green, a "vos" marker under the truck's km. Three to five posts fit at 390 px.
- **RoadNotice:** a yellow sign with a diamond "!" for what stretches the ETA: dirt road, rain, a document about to expire. One per screen.

## Do's and Don'ts

### Do:
- **Do** pair every document state with words and a colour: "En regla", "Vence en 5 días", "Falta cargar", "Rechazado".
- **Do** use Lucide icons at 2 px stroke through `Icon`, from `assets/icons/`.
- **Do** keep controls at `--height-control` so they reach 44 px on phones, and add the safe-area token to any new fixed element at a screen edge.
- **Do** write rioplatense Spanish with voseo and the trade's words (turno, acopio, playa, carta de porte, CTG, LiNTI, RTO/VTV). Say what happened and what to do in one line.
- **Do** import components from the barrel and extend them through props.

### Don't:
- **Don't** put a kicker or eyebrow label above a heading; the Topbar `breadcrumb` above a short title counts.
- **Don't** build a hero-metric template, nest cards, or add side-stripe borders.
- **Don't** set yellow text on white, or use gradients.
- **Don't** use emoji, Unicode glyphs as icons, or exclamation marks.
- **Don't** restyle a component with Tailwind utilities; they lose to its CSS and inline styles.
- **Don't** add a primary nav destination beyond five; the phone tab bar has no room.
