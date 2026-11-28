---
name: Sorgo
world: ruta-nacional
---

# Design

Sorgo's visual world is **Ruta Nacional**: the road signage a truck driver reads all day on Argentine highways (Vialidad Nacional's green direction signs, yellow warning signs, blue service signs, white km posts). The world lends type, palette, density and one signature move. Layout, navigation and controls stay standard web components.

Tokens live in `front/src/design-system/tokens/`; components in `front/src/design-system/components/`. Live specimen: `/sistema` in the front dev server.

## Scene

A camionero on an Android phone in the cab or at the acopio gate, in direct sun, often one-handed. Light theme, high contrast, large targets. Transporte uses the same system on desktop.

## Color

Committed shell: route green carries the navigation and the main trip fact; the page is light asphalt grey, cards white.

| Family | Role | Key values |
|---|---|---|
| `ruta` | Brand, primary actions, navigation, "en regla" | 700 `#0B5E3B` (sign green), 50 `#EAF4EE` |
| `senal` | Warnings and anything that changes the trip; active nav item; accent button | 400 `#F5C400` with `asfalto-900` text |
| `servicio` | Information, acopio and service facts | 600 `#1F57A8` |
| `asfalto` | Neutrals from sign white to ink | 0 `#FFFFFF`, 50 `#F2F3F1` page, 900 `#111311` ink |

Semantic aliases (`--surface-*`, `--text-*`, `--border-*`) map onto these; components use aliases or ramps, never raw hex. Yellow is never text on white: it is a surface with ink on it. No gradients.

## Typography

- **Barlow Semi Condensed** (500–800): headings, the big trip numbers, navigation, buttons. Derived from highway lettering.
- **Barlow** (400–700): body, labels, cells.
- **JetBrains Mono**: only for codes (CTG, CUIT, patentes).
- Base 16 px, scale 11/12/14/16/18/20/24/30/36/48/64. Tabular figures app-wide, so times and km never jitter.

## Signature move

The trip reads like the road: **RouteSign** (a green sign panel with destination, km and the arrival time at display size), **KmPosts** (progress drawn as km posts) and **RoadNotice** (a yellow warning sign for what stretches the ETA: dirt road, rain, a document about to expire). One of each per screen at most.

## Shape and depth

Radii 3/6/8/10/14 px; signs use 10 px with an inset 2.5 px white rule. Elevation is a short neutral shadow or a 1 px border, never both on the same box. Focus: 2 px ink outline plus a yellow halo.

## Voice

Rioplatense Spanish, voseo, the trade's own words (turno, acopio, playa, carta de porte, CTG, LiNTI, RTO/VTV). Say what happened and what to do in one line. No emoji, no exclamation marks.

## Rules

- No kicker or eyebrow label above headings.
- No hero-metric template, no nested cards, no side-stripe borders.
- Icons: Lucide at 2 px stroke via `Icon`; never emoji or Unicode glyphs.
- Document states always pair a colour with words: "En regla", "Vence en 5 días", "Falta cargar", "Rechazado".
