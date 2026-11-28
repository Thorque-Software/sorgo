# Proyecto: Sorgo

Turnero con identidad digital verificada para camiones que llegan a los silos
del Gran Rosario. El detalle funcional, las reglas y el plan de corte están en
[alcance.md](alcance.md).

## Equipo

| Integrante | Rol | Presencial / remoto |
|---|---|---|
| Lautaro | OCR, documentos y validación | A confirmar |
| Ivon | Turnero, turnos y QR | A confirmar |
| Diego | Design system y front | A confirmar |
| Gero | Optimización de rutas y ETA | A confirmar |

## Usuario

**Primario: el camionero** que lleva grano a un silo del Gran Rosario y hoy
pierde el turno por no saber a qué hora va a llegar realmente.

También usan el sistema:

- **Transportista:** carga viajes y asigna camioneros.
- **Operador de silo:** recibe los camiones en la puerta y controla el ingreso.

## Problema

En los picos de cosecha entran al Gran Rosario más de 5.000 camiones por día.
Antes de descargar, el camión recorrió caminos de tierra que con lluvia se
ponen lentos o intransitables, y al llegar al silo espera una fila mientras un
operador revisa papeles a mano.

Eso genera tres costos concretos:

1. **El ETA del GPS es optimista.** No contempla el tipo de suelo ni la lluvia.
   El camionero cree que llega a las 16:00, llega 16:50 y pierde el turno.
2. **La verificación es manual y presencial.** DNI, licencia, CUIT y datos del
   viaje se controlan en la puerta, uno por uno, con el camión detenido.
3. **Nadie ve la cola completa.** El transportista coordina por teléfono y el
   silo no sabe qué camiones van a llegar ni a qué hora.

## Solución

Sorgo calcula el **ETA real** del viaje combinando OSRM, el tipo de suelo de
OpenStreetMap y la lluvia de Open-Meteo; con ese ETA asigna un **turno** en el
silo. El camionero llega con su **documentación pre-validada** y un **QR de
ingreso**. El silo escanea el QR y da ingreso sin revisar papeles.

En una frase: **el turno se adapta al tiempo real del camino y la verificación
ocurre antes de llegar, no en la puerta.**

## Alcance para las 18:00

### Imprescindible para el pitch

- [ ] Login con tres roles: camionero, transportista y operador de silo.
- [ ] El transportista crea un camionero y carga un viaje (origen, silo,
      fecha, patente, carga, camionero).
- [ ] Sorgo calcula el ETA real y muestra el desglose: base OSRM, ajuste por
      suelo, ajuste por lluvia y minutos extra.
- [ ] Sorgo propone un turno compatible con el ETA real y el transportista lo
      confirma.
- [ ] El camionero ve su próximo turno, el ETA, la alerta de clima y el QR.
- [ ] El operador de silo escanea el QR, ve la documentación habilitada y da
      ingreso; el turno pasa a `check_in`.
- [ ] Carga y validación de documentación: OCR de DNI y licencia + reglas de
      vigencia, con aprobación manual como fallback.
- [ ] Estado de documentación visible: sin cargar, en revisión, habilitado o
      rechazado.
- [ ] Cola del día para el silo, con estado y espera estimada.
- [ ] Datos de demo y guion de demo ensayado.

### Deseable si sobra tiempo

- [ ] OCR de documentos adicionales (constancia de CUIT, seguro).
- [ ] Re-cálculo automático del ETA cada 15 minutos y alerta de reprogramación.
- [ ] Reprogramación automática de turno si el ETA se corre más de 20 minutos.
- [ ] Métricas de espera antes/después y no-shows.

### Fuera de alcance

- Validación legal de documentos contra RENAPER, ANSV o AFIP.
- Reconocimiento facial y biometría.
- Optimización de rutas con múltiples paradas o retornos de carga.
- Matching de cargas con camiones disponibles.
- Tráfico en vivo, peajes, combustible o costos del viaje.
- Pagos, liquidaciones o facturación.
- Integración con sistemas reales de silos o puertos.
- App nativa: se usa la web responsive/PWA existente.
- Offline completo: solo se contempla tolerancia a cortes breves.

## Tareas

| Tarea | Responsable | Estado |
|---|---|---|
| Auth y roles sobre el template | Ivon (back) + Diego (front) | Pendiente |
| Modelo de datos: carriers, drivers, documents, silos, slots, trips, turns | Ivon + Lautaro + Gero | Pendiente |
| Servicio de ETA (OSRM + OSM + Open-Meteo) | Gero | Pendiente |
| Asignación atómica de turnos | Ivon | Pendiente |
| QR firmado y validación en puerta | Ivon | Pendiente |
| Carga y estado de documentación | Lautaro | Pendiente |
| OCR de DNI y licencia | Lautaro | Pendiente |
| Design system y componentes base | Diego | Pendiente |
| Front camionero (turno + QR + docs) | Diego | Pendiente |
| Front transportista (camioneros + viajes) | Diego | Pendiente |
| Front silo (cola + escaneo + check-in) | Diego | Pendiente |
| Datos de demo y seed | Lautaro + Gero | Pendiente |
| Guion y ensayo del pitch | Lautaro + todos | Pendiente |

## Datos y APIs que usamos

| Fuente | Para qué | Notas |
|---|---|---|
| OSRM | Distancia y duración base del viaje | Fallback a estimación por distancia si falla |
| OpenStreetMap / Overpass | Tipo de suelo de los tramos (asfalto, ripio, tierra) | Cachear por ruta; si no hay dato, factor por zona |
| Open-Meteo | Lluvia acumulada 24 h y pronóstico 6 h | Sin API key |
| OpenStreetMap tiles | Mapa de la ruta | Uso liviano |
| QR | Generar el pase de ingreso | Token firmado, un solo uso |
| OCR | Extraer datos de DNI y licencia | Si falla, revisión manual |
| Template del repo | Auth, usuarios, design system y deploy | Ya existe |

## Pitch

- **Quién presenta:**
- **Demo, en orden:**
  1. Transportista carga un viaje a un silo con 15 km de tierra.
  2. Sorgo muestra ETA base vs. ETA real por lluvia y asigna turno.
  3. Camionero ve turno, alerta y QR.
  4. Silo escanea el QR, ve documentación habilitada y da ingreso.
  5. Cola y espera del día; cierre con impacto.
- **Qué partió de algo existente:** el template del repo (back, front, design
  system y CI). Todo lo específico de Sorgo se construyó durante el hackathon.

## Decisiones que ya tomamos

- **Un viaje tiene un camionero responsable a la vez.** Se puede reasignar
  antes del check-in; después, no. Dos camioneros por viaje (relevo) queda para
  después.
- **Qué se valida en la puerta:** QR, vigencia del turno, documentación del
  camionero y coincidencia con el viaje. No se valida autenticidad legal.
- **El "intermediario" que eliminamos es el verificador manual de papeles en
  el acceso al silo**, no el corredor comercial. Ver supuesto en
  [alcance.md](alcance.md#2-qué-significa-eliminar-al-intermediario).
- **La IA del MVP es un modelo determinista de ETA**, no un modelo de machine
  learning entrenado. Combina datos abiertos y reglas explicables.
- **El OCR es parte del MVP, pero no bloqueante.** Si falla o no hay proveedor,
  el silo puede aprobar la documentación manualmente y la demo sigue.
