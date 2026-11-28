# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Camionero (primary).** Grain truck driver on an Android phone, in the cab or at the silo/acopio gate, outdoors, often in direct sun, often one-handed, with spotty rural signal. Logs in with email and password, uploads personal documents, sees the assigned route with its real ETA, shows the entry QR at the silo.
- **Transporte.** Transport company office, desktop. Creates drivers, loads order routes (each route has an assigned driver), reviews driver, vehicle and trip documentation.
- **Admin.** Platform operator. Role and screens not defined yet.
- **Silo / turnero side.** Manages entry slots at the silo. Who operates it is not defined yet.

## Product Purpose

Sorgo gets grain trucks to the silo on time and with valid papers, so the driver does not lose the slot (turno) at the silo. Built for the Aleph Hackathon Rosario, logistics track (2026-11-28).

## Positioning

**ETA real.** A common GPS ETA assumes normal speed on paved roads. Sorgo combines OSRM distance and speed with the road surface type from OpenStreetMap and recent rain from Open-Meteo. Example: 15 km of dirt road after yesterday's rain adds the minutes of slower driving or a detour, and the turnero accounts for it.

## Operating Context

Argentine grain logistics (Rosario region): camioneros, empresas de transporte, silos and acopios, rural dirt roads affected by rain, harvest-season queues at the silo gate.

Documentation the domain requires:
- **Chofer:** DNI, Licencia Nacional de Conducir (clase C o E.1), LiNTI vigente, certificado de cobertura de ART. The driver also loads nombre y apellido and CUIT.
- **Vehículo:** cédulas de identificación de tractor y acoplado, RTO/VTV vigente, póliza de seguro automotor al día, inscripción en el R.U.T.A.
- **Viaje:** Carta de Porte Electrónica (CPE) activa con su Código de Trazabilidad de Granos (CTG) de 11 dígitos.

## Capabilities and Constraints

Planned, all four equally core:
- ETA real (OSRM + OpenStreetMap surface + Open-Meteo rain).
- Document validation with AI, with OCR as a possible addition.
- QR for silo entry, with face scan as a possible addition.
- Weather-based recommendations for the trip.

Also planned: turnero (silo slot scheduling) and AI route optimization for drivers' trips.

Stack: existing monorepo, React 19 + Vite PWA front (`front/`) and Express + Drizzle + Postgres API (`back/`). UI copy in Rioplatense Spanish.

Open questions (undecided, do not invent answers):
- Can one route have two drivers assigned?
- What exactly is validated in each document?
- Admin role scope; who operates the turnero.

## Brand Commitments

Name: **Sorgo**. No logo, colours or fonts exist; the design system defines them. The previous "Epublit" design system in `front/src/design-system/` belongs to another product and is not a brand commitment.

## Evidence on Hand

No real users, routes, documents, metrics or partner logos yet. Do not fabricate customers, partners or validation accuracy.

The pitch figures live in `front/src/features/landing/pitchDatos.json`, each with its source and a type: port waiting hours, the reference cost of an hour parked, trucks per year into Gran Rosario, the exchange rate and the 50-minute delay of the example trip; `pitch.ts` derives the savings from them. Team estimates, assumptions still to measure and the demo example (turno 16:00, arrival 16:50, kept in `EtaEjemplo.ts`) stay labelled as such wherever they appear.

## Product Principles

1. The driver's next action and the time to the slot are always the first thing on screen.
2. Document state is never ambiguous: valid, expiring, missing or rejected, with what to do next.
3. Works in the field: readable in direct sun, usable with one hand, tolerant of bad signal.
4. Explain the ETA: show why it differs from a normal GPS (surface, rain), not just a number.

## Accessibility & Inclusion

Outdoor use in direct sunlight: high contrast and large tap targets on the driver surfaces. WCAG 2.2 AA as the floor.
