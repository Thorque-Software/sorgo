# Alcance del proyecto: Sorgo

Documento de trabajo del equipo. Es la referencia para decidir qué se construye
antes de las 18:00 y qué se deja afuera. El resumen para el pitch está en
[proyecto.md](proyecto.md). El análisis de la validación documental —qué
documentos se usan, qué se chequea y por qué tarda— está en
[validacion-documental.md](validacion-documental.md).

## 1. Objetivo

Reducir el tiempo que un camión pierde entre que sale del campo y descarga en
el silo, y eliminar la revisión manual de documentación en el acceso.

El resultado que tenemos que poder mostrar es un flujo end-to-end:

> Un transportista carga un viaje → Sorgo calcula el ETA real → asigna un turno
> → el camionero llega con un QR → el silo escanea el QR y da ingreso sin
> revisar papeles.

## 2. Qué significa eliminar al intermediario

**Supuesto:** el intermediario que eliminamos es la persona que hoy controla
la documentación a mano en la puerta del silo (o el despachante que revisa
papeles antes del ingreso). No es el corredor comercial ni el acopiador.

Si el equipo se refería a otro intermediario, hay que corregir este supuesto
antes de seguir porque cambia el producto.

Lo que cambia con Sorgo:

| Hoy | Con Sorgo |
|---|---|
| El camionero entrega DNI, licencia y CUIT en la puerta. | Los carga antes y quedan pre-validados. |
| Un operador revisa papeles con el camión detenido. | El operador escanea un QR y ve el estado de la documentación. |
| El turno se pierde si el camión llega tarde. | El turno se asigna con un ETA que contempla suelo y lluvia. |
| El transportista coordina por teléfono. | Ve el viaje, el turno y el estado en un solo lugar. |

**Límite importante:** Sorgo no valida autenticidad legal contra RENAPER,
ANSV o AFIP. Valida que los datos estén completos, sean consistentes y estén
vigentes. Es una herramienta operativa, no un organismo de control.

## 3. Principios de alcance

1. **Demo end-to-end antes que features sueltas.** Si una pantalla no aparece
   en el pitch, no se construye.
2. **Un silo, un transportista y tres roles.** No hacemos multi-silo ni
   multi-empresa compleja para la demo.
3. **Datos simulados, APIs reales donde suman.** El silo, los turnos y los
   camioneros son de demo; OSRM, OSM y Open-Meteo son reales.
4. **La IA tiene que ser explicable.** El ETA muestra por qué suma minutos; el
   OCR muestra qué extrajo y qué no pudo leer.
5. **Todo tiene fallback.** Si falla el OCR, se aprueba a mano. Si falla la
   cámara, se ingresa un código. Si falla una API, se usa un valor cacheado.

## 4. Equipo y ownership

| Integrante | Vertical | Entregable principal |
|---|---|---|
| Lautaro | OCR y documentos | Carga, extracción, reglas y estado de documentación |
| Ivon | Turnero | Slots, asignación de turnos, QR y check-in |
| Diego | Design system y front | Componentes y pantallas de los tres roles |
| Gero | Rutas y ETA | OSRM + suelo OSM + lluvia Open-Meteo y mapa |

**Transversales:** modelo de datos, auth/roles, seed de demo, guion del pitch y
pruebas end-to-end. Los cuatro participan.

Cada dueño de vertical define el contrato de datos de su parte; Diego lo baja a
pantalla. Diego arranca por el design system y después arma las pantallas.
Nadie bloquea a otro esperando una pantalla: primero se acuerda el contrato y
se trabaja con datos de muestra.

## 5. Actores y permisos

| Rol | Puede | No puede |
|---|---|---|
| **Camionero** | Ver y editar su perfil; cargar documentos; ver su turno, ETA, alertas y QR; cancelar su turno antes del check-in. | Ver viajes de otros; crear viajes; aprobar documentos; dar ingreso. |
| **Transportista** | Crear camioneros de su empresa; cargar viajes; asignar camionero; pedir turno; ver estado de sus viajes y documentos. | Ver datos de otra empresa; aprobar documentos; dar ingreso en el silo. |
| **Operador de silo** | Ver la cola del día; escanear QR; validar ingreso; aprobar o rechazar documentación; iniciar y completar la atención. | Ver viajes que no van a su silo; editar viajes del transportista. |

Para el MVP, el operador de silo cumple también el rol de administrador. No
hacemos un cuarto rol de "admin global".

## 6. Flujo principal end-to-end

1. **El transportista inicia sesión** y crea un camionero con nombre, apellido,
   DNI, CUIT, email y licencia.
2. **El camionero inicia sesión** con las credenciales que le dio la empresa y
   completa o confirma sus documentos.
3. **El transportista carga un viaje**: origen, silo de destino, fecha de
   salida, patente, carga y camionero asignado.
4. **Sorgo calcula el ETA real** y muestra el desglose: duración base de OSRM,
   ajuste por tipo de suelo y ajuste por lluvia.
5. **Sorgo propone el primer turno compatible** con ese ETA y con capacidad
   libre en el silo. El transportista confirma.
6. **El camionero ve su turno** con hora, ETA, recomendación de salida y QR.
7. **El camionero llega al silo.** El operador escanea el QR.
8. **Sorgo valida** que el QR sea auténtico, que el turno esté vigente y que la
   documentación esté habilitada.
9. **El operador da ingreso.** El turno pasa a `check_in` y la cola se
   actualiza.
10. **Al terminar la descarga**, el operador marca el turno como `completado` y
    queda registrada la espera.

## 7. Historias de usuario y criterios de aceptación

Prioridad: **P0** = imprescindible para la demo; **P1** = deseable; **P2** =
fuera del MVP.

### 7.1 Camionero

#### C1 — Iniciar sesión (P0)

Como camionero quiero entrar con email y contraseña para ver mi turno.

- Con credenciales válidas, entra y ve su próximo turno.
- Con credenciales inválidas, ve un error claro y no accede.
- La sesión se mantiene al recargar (auth existente del template).

#### C2 — Cargar y validar el legajo (P0)

Como camionero quiero cargar mi DNI, licencia, documentos del vehículo y la
CPE del viaje para quedar habilitado antes de llegar al silo.

- Puede cargar foto de DNI y licencia, y completar nombre, apellido, DNI,
  CUIT, subclase y vencimiento de licencia.
- El transportista (o el camionero) carga cédula del chasis y acoplado,
  seguro y VTV/RTO.
- La CPE se asocia al viaje por número/QR; se cruzan patente, chofer, CUIT,
  origen, destino, planta, especie, campaña, kilos y cupo.
- El sistema valida formatos, vencimientos, subclase compatible y
  coincidencias entre documentos.
- El estado queda `en_revision`, `habilitado`, `observado` o `rechazado` con
  motivo.
- Si está rechazado, puede volver a cargar.
- Si el OCR no está disponible o la confianza es baja, el estado queda
  `en_revision`/`observado` y el silo puede aprobar manualmente.

#### C3 — Ver turno y QR (P0)

Como camionero quiero ver mi turno y mi QR para saber cuándo salir y entrar
sin papeles.

- La pantalla principal muestra silo, fecha, hora, estado y cuenta regresiva.
- El QR aparece solo si el turno está `confirmado` y la documentación está
  `habilitado`.
- Si la documentación está pendiente, ve qué falta y no ve el QR.
- Puede cancelar el turno antes del check-in; la confirmación la hace el
  transportista al asignarlo.

#### C4 — Ver alerta de camino y clima (P0)

Como camionero quiero saber si la lluvia me va a hacer llegar tarde.

- Si la ruta tiene tramos de tierra y llovió, ve los minutos extra y una
  recomendación de salida.
- Si no hay riesgo, ve "sin alertas".
- La alerta muestra la fuente: lluvia acumulada y tipo de suelo.

### 7.2 Transportista

#### T1 — Crear camionero (P0)

Como transportista quiero dar de alta a mis camioneros para asignarles viajes.

- Formulario: nombre, apellido, DNI, CUIT, email, teléfono, licencia,
  categoría y vencimiento.
- Se crea un usuario con rol camionero y una contraseña inicial.
- No se puede repetir email ni DNI dentro de la empresa.
- El camionero aparece en la lista y puede iniciar sesión.

#### T2 — Cargar viaje (P0)

Como transportista quiero cargar un viaje para reservar un turno en el silo.

- Formulario: origen, silo de destino, fecha y hora de salida, vehículo
  (chasis/acoplado), CPE/cupo, carga y camionero.
- El transportista elige un vehículo de su flota o lo crea si no existe.
- Al elegir origen y silo, el sistema muestra una vista previa del ETA con
  desglose antes de confirmar.
- Solo se pueden asignar camioneros y vehículos de la propia empresa.
- El viaje queda `planificado` y se puede editar mientras no tenga turno
  confirmado; después, un cambio de hora obliga a reprogramar.

#### T3 — Asignar turno (P0)

Como transportista quiero que Sorgo me proponga el mejor turno según el ETA
real.

- El sistema propone el primer slot con capacidad libre compatible con la
  llegada estimada.
- El transportista puede aceptar la propuesta o elegir otro slot disponible
  del mismo día.
- La reserva es atómica: no se puede sobrevender la capacidad del slot.
- El turno queda `confirmado` solo si el camionero está habilitado.
- Si no hay slot, se muestra el próximo disponible.

#### T4 — Seguir el viaje (P1)

Como transportista quiero ver el estado de mis viajes y camioneros.

- Lista con viaje, camionero, turno, ETA, estado de documentación y estado del
  turno.
- Se ve si el camionero ya hizo check-in.
- Los datos se actualizan al recargar; tiempo real automático es P1.

### 7.3 Operador de silo

#### S1 — Ver la cola del día (P0)

Como operador quiero ver los turnos del día para organizar la descarga.

- Tabla ordenada por hora: turno, camionero, patente, carga, documentación,
  ETA y estado.
- Se puede filtrar por estado (`confirmado`, `check_in`, `completado`,
  `no_show`).
- Se ve la cantidad de camiones y la espera estimada.

#### S2 — Escanear QR y dar ingreso (P0)

Como operador quiero escanear el QR para habilitar el ingreso sin revisar
papeles.

- La pantalla abre la cámara y escanea el QR; también acepta un código manual.
- Si el QR es válido, muestra camionero, DNI (últimos 4), patente, carga,
  documentación y hora del turno.
- Si es inválido, muestra el motivo: vencido, usado, turno de otro silo,
  documentación pendiente o turno cancelado.
- Al confirmar, el turno pasa a `check_in` y se registra la hora.

#### S3 — Revisar documentación (P1)

Como operador quiero aprobar documentación pendiente cuando el OCR no alcanza.

- Lista de documentos en revisión con imagen y datos extraídos.
- Puede aprobar o rechazar con motivo.
- Al aprobar, el camionero queda habilitado y se puede emitir el QR de sus
  turnos pendientes.
- Si el OCR no está estable, esta historia y `/documents/:id/review` pasan a P0.

#### S4 — Iniciar y completar atención (P1)

Como operador quiero registrar cuándo empieza y termina la descarga para medir
la espera.

- Botón "Iniciar descarga" registra `serviceStartedAt`.
- Botón "Completar" registra `completedAt`.
- La espera real es `serviceStartedAt - checkedInAt`.
- Si no se usa "Iniciar descarga", la espera queda sin dato (no se inventa).

### 7.4 ETA y rutas

#### E1 — Calcular ETA real (P0)

Como sistema quiero calcular un ETA que contemple suelo y lluvia para asignar
un turno realista.

- Recibe origen, destino y fecha de salida.
- Devuelve distancia, duración base, duración real, minutos extra, desglose
  por tipo de suelo, lluvia acumulada y confianza.
- Responde en menos de 3 segundos con caché; si tarda, muestra "calculando".
- Si OSRM falla, usa una estimación por distancia y marca confianza baja.

#### E2 — Recalcular ETA (P1)

Como sistema quiero actualizar el ETA para avisar si el camión se atrasa.

- Se recalcula al crear el viaje, 15 minutos antes de la salida y cada 15
  minutos mientras el viaje está activo.
- Si el ETA supera el inicio del turno por más de 20 minutos, muestra una
  alerta y propone el siguiente slot.
- La reprogramación automática es P2; en el MVP la confirma una persona.

#### E3 — Recomendación de viaje (P0)

Como camionero quiero una recomendación concreta para no perder el turno.

- Con lluvia y tierra: "Salí X minutos antes" o "Ruta con riesgo, verificá el
  camino".
- Sin riesgo: "Sin alertas para tu ruta".
- Si el ETA no llega al turno: "Vas a llegar tarde; reprogramá el turno".
- La recomendación se genera con reglas y textos claros, no con un chatbot.

## 8. Reglas de negocio y decisiones

### 8.1 Un viaje, un camionero

- Cada viaje tiene **un camionero responsable** (`driverId` obligatorio).
- Se puede reasignar antes del check-in. Después del check-in, no.
- Un camionero no puede tener dos turnos confirmados que se superpongan.
- Dos camioneros en un mismo viaje (relevo) queda fuera del MVP. El modelo
  puede agregar `secondaryDriverId` más adelante.

**Por qué:** el turno y el QR identifican a una persona en la puerta. Si hay
dos, no queda claro quién es responsable del ingreso.

### 8.2 Qué se valida en el acceso

El detalle de cada control y de sus fallas está en
[validacion-documental.md](validacion-documental.md#4-qué-se-valida-en-concreto).

| Control | Qué mira | Automático | Resultado |
|---|---|---|---|
| QR | Firma, estado, vigencia, silo, no usado | Sí | Habilita o rechaza |
| Turno / cupo | Código, fecha, banda, silo/planta, patente, no usado | Sí | Habilita o rechaza |
| Identidad | DNI, nombre, CUIT, foto | Sí (OCR/reglas) + visual | Habilita o muestra al operador |
| Licencia | Vigencia, subclase C1/C2/C3 o E1, restricciones | Sí (OCR/reglas) | Habilita o rechaza |
| Vehículo | Cédula chasis y acoplado, seguro, VTV/RTO, patente | Sí (OCR/reglas) | Habilita o rechaza |
| CPE | CTG, N° CPE, estado, vigencia, CUITs, chofer, patente, origen, destino, planta, especie, campaña, pesos, N° Turno, duplicados | Sí (QR/campos/reglas) | Habilita o rechaza |
| Legajo de empresa | Constancia AFIP, ART, CNRT, F931, libre deuda (según planta) | Sí (vigencia) + revisión | Habilita o rechaza |
| Identidad visual | Nombre, foto y últimos 4 del DNI | Muestra al operador | El operador confirma |
| Carga física | Patente, especie y kilos contra la balanza | Muestra al operador | El operador/balanza confirma |

### 8.3 Qué no se valida

- Autenticidad legal de DNI, licencia, cédula, seguro, VTV o CUIT contra
  registros oficiales (RENAPER, ANSV, DNRPA, AFIP, aseguradora).
- Identidad biométrica o reconocimiento facial.
- Calidad, humedad o peso del grano.
- Documentación fitosanitaria, aduanera o de comercio exterior.
- Antecedentes del camionero.
- Que el vehículo esté físicamente apto: la VTV se valida como documento,
  no como inspección.

Estos puntos se dicen explícitamente en el pitch para no prometer de más.

### 8.4 Estados del turno

| Estado | Significado | Quién lo cambia |
|---|---|---|
| `confirmado` | Slot reservado y documentación habilitada. | Transportista / sistema |
| `check_in` | El camionero se presentó y el QR fue validado. | Operador de silo |
| `completado` | Terminó la atención. | Operador de silo |
| `cancelado` | Se liberó el slot antes del check-in. | Transportista / camionero |
| `no_show` | Pasó la tolerancia y no se presentó. | Operador / sistema (P1) |

Transiciones válidas:

```text
confirmado ──▶ check_in ──▶ completado
    │
    ├──▶ cancelado
    └──▶ no_show
```

- No se puede hacer check-in de un turno `cancelado`, `completado` o
  `no_show`.
- No se puede cancelar después del check-in.
- La tolerancia de no-show es de 30 minutos desde el inicio del slot (P1).

### 8.5 Documentación

El legajo mínimo para el MVP se arma con tres capas: persona, vehículo y
viaje. La empresa se suma como cuarta capa si la planta lo exige.

| Documento | Obligatorio | Validación MVP |
|---|---|---|
| DNI (foto + número) | Sí | 7 u 8 dígitos; nombre coincide con licencia y CPE |
| Licencia (foto + número, subclase, vencimiento) | Sí | Vigente; C1/C2/C3 para rígido, E1 para articulado; sin restricciones incompatibles |
| CUIT del chofer | Sí | 11 dígitos, dígito verificador, coincide con CPE |
| CPE (PDF/QR + campos) | Sí | CTG, N° CPE, estado activo, vigencia, CUITs, chofer, patente, origen/destino, planta, especie, campaña, pesos, N° Turno, no duplicada |
| Cupo / turno | Sí | Código, fecha, banda, planta, patente, no usado |
| Cédula del chasis y del acoplado | Sí | Patente contra seguro, VTV y CPE; titular contra transportista |
| Seguro (póliza + pago) | Sí | Vigencia, patente, cobertura, cuota al día |
| VTV / RTO (chasis y acoplado) | Sí | Vigencia, patente, resultado aprobado |
| Constancia de AFIP / ART / CNRT / F931 / libre deuda | Según planta | Vigencia y coincidencia con la empresa/chofer |
| Teléfono | No | — |

Estados del camionero / legajo:

- `sin_documentos`: no cargó nada.
- `en_revision`: cargó y espera validación.
- `habilitado`: todos los obligatorios aprobados y vigentes.
- `observado`: hay un dato amarillo (baja confianza, falta un campo no
  bloqueante) que requiere revisión.
- `rechazado`: hay un documento inválido o una inconsistencia de fondo.
- `vencido`: un documento venció después de haber sido aprobado.

Reglas:

- Un camionero `habilitado` puede recibir turno y QR. Un legajo `observado`
  puede recibir turno, pero el QR queda bloqueado hasta resolver la
  observación. Un legajo `rechazado` o `vencido` no recibe turno.
- Si la licencia, el seguro o la VTV vencen, el estado se recalcula al leer y
  se bloquea el QR.
- El OCR es parte del MVP: extrae DNI, licencia, cédula, seguro, VTV y CPE.
  Si la confianza es baja o falta un campo crítico, va a revisión manual.
- La CPE se valida por QR/estado y por cruce de campos. Si no hay acceso
  online a ARCA, se valida el PDF/QR y se marca confianza media.
- El cupo se valida contra el turno de Sorgo. Si hay integración con STOP, se
  contrasta el código; si no, se compara con los datos del viaje.
- Los documentos de empresa se cargan una vez por transportista y se
  controlan por vencimiento, no por viaje.
- Las imágenes se guardan en storage local del back; no se exponen públicamente.
- Para la demo se usan las muestras ficticias de
  [`ejemplos-documentos/`](ejemplos-documentos/README.md), sin datos reales.

### 8.6 QR de ingreso

- Se genera un JWT firmado con `turnId`, `driverId`, `siloId`, `jti` y `exp`.
- Es válido desde 60 minutos antes del inicio del slot.
- `exp` = fin del slot + 30 minutos.
- Es de **un solo uso**: al hacer check-in se marca el `jti` como usado.
- Si el turno se marca `no_show` o `cancelado`, el QR deja de ser válido.
- Solo se emite si el turno está `confirmado` y el camionero `habilitado`.
- El QR no contiene DNI, licencia ni datos sensibles; solo identificadores.
- Fallback: código manual de 6 caracteres asociado al mismo turno, para la
  demo si falla la cámara. No es un mecanismo de producción.

### 8.7 Modelo de ETA

Entrada: origen, destino y fecha/hora de salida.

1. **Base:** OSRM devuelve distancia y duración.
2. **Suelo:** se toma la geometría y se identifica el tipo de suelo de cada
   tramo con datos de OSM (Overpass). Si no se puede, se usa un factor por
   zona o un valor cargado en el viaje.
3. **Lluvia:** Open-Meteo devuelve precipitación acumulada de las últimas 24 h
   y pronóstico de las próximas 6 h en origen y destino. Se toma el máximo.
4. **Ajuste:** se aplica un factor por suelo y lluvia, y se suma un buffer de
   acceso al silo.

Fórmula del MVP:

```text
eta_real = duracion_osrm × factor_suelo × factor_lluvia + 15 min
```

Factores iniciales (a calibrar con la demo):

| Suelo | Seco | Lluvia < 5 mm | Lluvia 5–20 mm | Lluvia > 20 mm |
|---|---|---|---|---|
| Asfalto | 1,00 | 1,00 | 1,05 | 1,10 |
| Ripio | 1,20 | 1,30 | 1,45 | 1,60 |
| Tierra | 1,45 | 1,60 | 1,85 | 2,10 |
| Sin dato | 1,15 | 1,20 | 1,30 | 1,40 |

- Si hay varios tipos de suelo, se pondera por longitud del tramo.
- Si la lluvia supera 30 mm y hay tierra, se marca riesgo alto y se recomienda
  verificar el camino o buscar alternativa.
- Se redondea a múltiplos de 5 minutos.
- Confianza: alta (OSRM + suelo + clima), media (falta suelo), baja (fallback).
- Para la demo, el análisis de suelo de la ruta se precalcula y se cachea; el
  request en vivo solo combina OSRM + clima + cache.

**Importante:** en el MVP esto es un modelo determinista y explicable, no un
modelo de machine learning entrenado. En el pitch se presenta como
"optimización con datos abiertos", sin exagerar.

### 8.8 Asignación de turno

- El silo tiene slots de 30 minutos con capacidad de 2 camiones (dato de demo).
- El sistema busca el primer slot del mismo día con:
  - `inicio_slot >= salida + eta_real`,
  - capacidad libre,
  - mismo silo.
- Si no hay, muestra el próximo día disponible.
- La reserva se hace en una transacción y con control de capacidad para evitar
  sobreventa.
- Si el camionero no está habilitado, no se confirma el turno; el viaje queda
  `documentacion_pendiente` y se avisa qué falta.
- Si el ETA cambia y ya no llega, se alerta y se propone otro slot. La
  reprogramación automática es P2.

### 8.9 Cómo medimos la espera

- `checkedInAt`: cuando el operador valida el QR.
- `serviceStartedAt`: cuando el operador marca "Iniciar descarga".
- `completedAt`: cuando marca "Completar".
- `espera_real = serviceStartedAt - checkedInAt`.
- `espera_estimada` al hacer check-in = camiones adelante × tiempo medio de
  atención ÷ cantidad de bocas. Para la demo: 20 min por camión y 1 boca.
- Si no se marca "Iniciar descarga", no se inventa la espera: queda sin dato.

### 8.10 Casos borde

| Caso | Comportamiento MVP |
|---|---|
| El camión llega tarde | Alerta; el operador decide si lo recibe o lo reprograma. |
| El camión no llega | Se marca `no_show` a los 30 min (P1) o a mano. |
| El QR ya se usó | Se rechaza con "turno ya utilizado". |
| El QR está vencido | Se rechaza; el operador puede hacer override con motivo (P1). |
| El turno es de otro silo | Se rechaza. |
| La documentación está vencida | Se bloquea el QR y se pide renovar. |
| La CPE no coincide con patente/chofer/planta | Se bloquea; se corrige o reemite en origen. |
| La CPE está vencida o con contingencia | Se bloquea; se resuelve en ARCA antes de circular. |
| Falta VTV, seguro o cédula del acoplado | Se bloquea; no se puede dar ingreso. |
| Un documento está ilegible | Va a revisión manual (amarillo); no se rechaza de entrada. |
| El camionero se reasigna | Solo antes del check-in. |
| No hay slots | Se muestra el próximo disponible. |
| Falla OSRM | Se usa estimación por distancia y confianza baja. |
| Falla Open-Meteo | Se usa ETA base y se avisa "sin dato de clima". |
| Falla Overpass | Se usa factor por zona y se avisa "suelo estimado". |
| Falla la cámara | Se ingresa el código manual. |

## 9. Modelo de datos mínimo

| Tabla | Campos clave | Notas |
|---|---|---|
| `users` | id, email, password, role | Ya existe; agregar rol |
| `carriers` | id, userId, nombre, cuit | Empresa transportista |
| `drivers` | id, userId, carrierId, nombre, apellido, dni, cuit, teléfono, fotoUrl, licencia, subclase, vencimiento, estado | Un usuario por camionero |
| `vehicles` | id, carrierId, dominio, tipo, marca, modelo, año, chasis, acopladoDominio, estado | Chasis y acoplado; el acoplado puede ser otra fila |
| `documents` | id, entityType (`driver`/`vehicle`/`carrier`/`trip`), entityId, tipo, archivo, ocrJson, confianza, estado, vigencia, motivoRechazo, revisadoPor, revisadoAt | DNI, licencia, cédula, seguro, VTV, CPE, constancia AFIP, ART |
| `silos` | id, nombre, dirección, lat, lng, horario, slotMinutos, capacidadPorSlot | Un silo para la demo |
| `slots` | id, siloId, inicio, fin, capacidad | Seed de turnos |
| `trips` | id, carrierId, driverId, vehicleId, siloId, origen, lat, lng, carga, patente, patenteAcoplado, ctg, cpeNumber, cpeStatus, turnoCode, campaign, grossWeightKg, tareWeightKg, netWeightKg, salida, distanciaKm, etaBaseMin, etaRealMin, desgloseJson, estado | Viaje/pedido |
| `turns` | id, tripId, slotId, driverId, siloId, estado, turnoCode, qrJti, manualCode, checkedInAt, serviceStartedAt, completedAt, esperaMin | Turno |
| `eta_snapshots` | id, tripId, calculadoAt, etaRealMin, desgloseJson | P1; historial de ETA |

Convenciones: seguir `back/ARCHITECTURE.md` (PK compuesta por usuario/empresa,
soft delete, repository/service/controller). No duplicar tablas que ya resuelve
el template.

## 10. API mínima

| Método | Ruta | Rol | Para qué | Prioridad |
|---|---|---|---|---|
| POST | `/user/login` | Público | Login | P0 (existe) |
| POST | `/user/register` | Público | Alta inicial | P0 (existe) |
| GET | `/user` | Autenticado | Perfil y rol | P0 (existe) |
| POST | `/carriers/drivers` | Transportista | Crear camionero | P0 |
| GET | `/carriers/drivers` | Transportista | Listar camioneros | P0 |
| POST | `/trips` | Transportista | Crear viaje | P0 |
| GET | `/trips` | Transportista | Listar viajes | P0 |
| GET | `/trips/:id` | Transportista | Detalle del viaje | P0 |
| POST | `/trips/:id/turns` | Transportista | Asignar turno | P0 |
| GET | `/drivers/me` | Camionero | Perfil | P0 |
| PUT | `/drivers/me` | Camionero | Editar perfil | P1 |
| POST | `/carriers/vehicles` | Transportista | Crear vehículo (chasis/acoplado) | P0 |
| GET | `/carriers/vehicles` | Transportista | Listar vehículos | P0 |
| POST | `/documents` | Camionero / transportista | Subir DNI, licencia, cédula, seguro, VTV o CPE | P0 |
| GET | `/documents` | Autenticado | Ver legajo y estado | P0 |
| GET | `/documents/:id` | Autenticado | Detalle, documentos extraídos y estado | P0 |
| POST | `/documents/:id/validate` | Autenticado | Cruzar documentos y devolver semáforo | P0 |
| POST | `/documents/:id/review` | Operador | Aprobar o rechazar documentación | P0 |
| GET | `/documents/:id/files/:index` | Autenticado | Ver el archivo original cargado | P0 |
| POST | `/cpe/validate` | Camionero / transportista | Validar CPE y cupo contra el viaje | P0 |
| GET | `/drivers/me/turns` | Camionero | Ver turnos | P0 |
| GET | `/turns/:id/qr` | Camionero | Obtener QR | P0 |
| POST | `/turns/:id/cancel` | Camionero / transportista | Cancelar | P1 |
| GET | `/silos` | Autenticado | Elegir silo | P0 |
| GET | `/silos/:id/turns` | Operador | Cola del día | P0 |
| POST | `/access/validate` | Operador | Validar QR | P0 |
| POST | `/turns/:id/check-in` | Operador | Dar ingreso | P0 |
| POST | `/turns/:id/start` | Operador | Iniciar descarga | P1 |
| POST | `/turns/:id/complete` | Operador | Completar | P1 |
| POST | `/documents/:id/review` | Operador | Aprobar/rechazar | P1 |
| POST | `/eta/preview` | Transportista | ETA antes de crear | P0 |
| GET | `/trips/:id/eta` | Autenticado | ETA actual | P0 |

Los endpoints de documentos y ETA pueden devolver datos simulados si la
integración real no está lista, pero la forma de la respuesta se respeta desde
el principio para no rehacer el front.

## 11. Pantallas mínimas

| Pantalla | Ruta | Rol | Qué muestra |
|---|---|---|---|
| Login | `/login` | Todos | Email y contraseña |
| Home camionero | `/camionero` | Camionero | Próximo turno, ETA, alerta, QR |
| Documentos | `/camionero/documentos` | Camionero | Carga y estado |
| Viajes | `/transporte` | Transportista | Lista y estado |
| Nuevo viaje | `/transporte/viajes/nuevo` | Transportista | Formulario + ETA + slot |
| Cola del silo | `/silo` | Operador | Turnos del día |
| Escanear QR | `/silo/scan` | Operador | Cámara + código manual |
| Detalle de turno | `/silo/turnos/:id` | Operador | Datos y acciones |
| Documentos pendientes | `/silo/documentos` | Operador | Revisión manual (P1) |

Usar el design system existente (`front/src/design-system/`). Diego define los
componentes; las pantallas se arman con datos de muestra antes de conectar la
API.

El design system de `front/src/design-system/` ya está creado con el mundo
visual **Ruta Nacional** (`DESIGN.md` en la raíz). Componentes que conviene
reutilizar:

- `PhotoUpload` para documentos.
- `Table` para la cola del silo.
- `Badge` para estados de documento/turno.
- `Dialog` para confirmaciones.
- `Input`, `Field`, `Select` y `SegmentedControl` para formularios.
- `RouteSign` para el turno/ETA principal (destino, km, hora de llegada).
- `KmPosts` para el progreso del viaje.
- `RoadNotice` para la alerta de clima/documento que corre el ETA.
- `Icon` con los iconos nuevos: `clock`, `cloud-rain`, `file-check`,
  `file-clock`, `file-x`, `qr-code`, `route`, `scan-face`, `shield-check`,
  `map-pin`, `navigation`, `sun`.

`StatCard` ya no existe: para métricas simples usar `Card` o una composición
con `RouteSign`. El visor de QR no existe: se resuelve con una librería de QR
y un componente nuevo.

## 12. Datos de demo

- **Silo:** "Silo Gran Rosario", lat `-32.947`, lng `-60.635`.
- **Transportista:** "Transporte Los Primos", CUIT `30-71234567-8`.
- **Camionero:** Juan Pérez, DNI `30.123.456`, CUIT `20-30123456-3`,
  licencia subclase E1, vencimiento 2027.
- **Vehículo:** chasis `AB123CD` + acoplado `AC456DE` (articulado).
- **Viaje:** origen "Campo Pérez, Santa Fe" (`-32.998`, `-60.767`), destino
  "Silo Gran Rosario" (planta `20573`, localidad Pérez, Santa Fe), carga
  "Soja", patente `AB123CD` / `AC456DE`, salida 15:00.
- **CPE:** CTG `10987654321`, N° CPE `00000-00009999`, estado activo,
  campaña `2526`, N° Turno/cupo `NM32009999`, pesos bruto/tara/neto
  `45.000 / 15.000 / 30.000 kg`.
- **Ruta:** 15 km de tierra; lluvia acumulada 12 mm en las últimas 24 h.
- **ETA:** base 35 min, real 75 min; salida 15:00, llegada 16:15, turno 16:30.
- **Slots:** 16:00, 16:30 y 17:00, capacidad 2.
- **Cola:** 3 turnos en distintos estados para que la pantalla del silo no esté
  vacía.
- **Usuarios:** `camionero@sorgo.demo`, `transporte@sorgo.demo`,
  `silo@sorgo.demo`; contraseña `sorgo1234`.
- **Documentos:** muestras ficticias de DNI, licencia, cédula, seguro, VTV,
  CPE y cupo en [`ejemplos-documentos/`](ejemplos-documentos/README.md); si
  el OCR falla, los mismos datos se cargan a mano.
- **Reset:** un comando de seed deja la demo reproducible en menos de 1 minuto.

No usar datos personales reales. Si se usan fotos de documentos, que sean
ficticias y generadas para la demo.

## 13. Plan de corte

Si el tiempo no alcanza, se recorta en este orden:

1. **Reprogramación automática.** Se muestra alerta y se reprograma a mano.
2. **"Iniciar descarga".** La espera queda sin dato; la cola sigue funcionando.
3. **Métricas históricas.** Se muestra solo la cola del día.
4. **Revisión de documentos en el silo.** Se usan documentos pre-aprobados en
   el seed.
5. **Escaneo con cámara.** Se usa el código manual.
6. **Creación de viaje desde el front.** Se usa un viaje precargado y se
   muestra el resto del flujo.

El OCR no se corta: si la integración no está estable, se usa la carga manual +
aprobación del silo, que es el mismo flujo con un paso humano. Lo que **no** se
corta: ETA con desglose, turno asignado, QR, validación en puerta, check-in y
cola del silo. Sin eso no hay demo.

## 14. Guion de demo (4–5 minutos)

| Tiempo | Qué se muestra | Fallback |
|---|---|---|
| 0:00–0:40 | Problema: 5.000 camiones/día, tierra, lluvia, papeles en la puerta. | — |
| 0:40–2:00 | Transportista carga el viaje; se ve ETA base vs. real y se confirma el turno. | Viaje precargado. |
| 2:00–2:50 | Camionero ve turno, recomendación de salida y QR. | QR estático de demo. |
| 2:50–4:00 | Silo escanea el QR, ve documentación habilitada y da ingreso. | Código manual. |
| 4:00–4:40 | Cola del día y espera; antes/después. | Captura de pantalla. |
| 4:40–5:00 | Cierre: impacto, límites y próximos pasos. | — |

Ensayo mínimo: dos corridas completas antes de las 18:00, una con cada
integrante en su rol.

## 15. Métricas e impacto

Estimación para dimensionar el problema, no medición:

- 5.000 camiones/día en pico.
- 5 minutos de control manual por camión = ~416 horas/día en la región.
- Si el control baja a 1 minuto, se liberan ~333 horas/día de trabajo operativo.
- Un turno perdido puede costar 1–3 horas de espera o un viaje reprogramado.

Objetivos del piloto (a validar, no prometer):

- Control en puerta: menos de 60 segundos.
- Espera promedio: -30 %.
- No-shows: -20 %.
- Cero revisión de papeles en la puerta.

En el pitch, decir "estimamos" y "a validar en un piloto", no presentar estas
cifras como resultados medidos.

## 16. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Límites de OSRM/Overpass/Open-Meteo | La demo se queda sin ETA | Cachear, timeout y fallback por distancia |
| No hay API pública de CPE/STOP | No se puede validar online en la demo | Validar QR/PDF y campos; integración futura |
| OCR impreciso | Documentación no se habilita | Aprobación manual y documentos precargados |
| Cámara del navegador falla | No se puede escanear | Código manual |
| Datos personales | Riesgo legal | Solo datos ficticios; no mostrar documentos reales |
| "Validar documentos" suena a validación legal | Promesa excesiva | Aclarar alcance en el pitch |
| Falta de tiempo | No llega el flujo completo | Plan de corte y ownership claro |
| API pública lenta en el venue | Demo trabada | Cache local y video/capturas de respaldo |
| Cambios de último momento | Romper la demo | Congelar `main` a las 16:30; probar el deploy |

## 17. Definition of Done

- [ ] Deploy accesible (o local reproducible) con seed de demo.
- [ ] Login de los tres roles.
- [ ] Transportista crea camionero y viaje.
- [ ] ETA real con desglose visible.
- [ ] Turno confirmado con capacidad.
- [ ] Camionero ve QR y alerta.
- [ ] Silo escanea/valida QR y da ingreso.
- [ ] Legajo con DNI, licencia, cédula, seguro, VTV y CPE.
- [ ] CPE y cupo validados contra el viaje.
- [ ] Estado de documentación visible.
- [ ] Cola del silo actualizada.
- [ ] Reset de demo en menos de 1 minuto.
- [ ] Dos ensayos completos.
- [ ] Pitch de 3–5 minutos.
- [ ] Sin datos personales reales.
- [ ] Link del repo/prototipo subido a Hacki antes de las 18:00.

## 18. Decisiones abiertas para confirmar hoy

1. **¿"Intermediario" es el verificador de la puerta?** Supuesto actual: sí.
2. **¿Quién aprueba documentos?** Supuesto: el operador de silo, con fallback
   manual. Alternativa: un admin de Sorgo.
3. **¿Proveedor de OCR?** Lautaro define; si no hay API key, se usa revisión
   manual y se muestra el flujo igual.
4. **¿Capacidad y horario del silo?** Supuesto: slots de 30 min, 2 camiones,
   de 8:00 a 18:00.
5. **¿Con qué se escanea el QR?** Supuesto: cámara del celular/notebook del
   operador, con código manual de respaldo.
6. **¿Se muestra el escaneo de cara?** Supuesto: solo como roadmap, no se
   implementa.
7. **¿El camionero se autorregistra o lo crea el transportista?** Supuesto:
   lo crea el transportista; el autorregistro queda para después.
8. **¿Se muestra el flujo del transportista o se usa un viaje precargado?**
   Supuesto: se muestra si está listo; si no, se usa el precargado.
9. **¿Diego hace todas las pantallas o cada vertical arma la suya?** Supuesto:
   Diego arma el design system y las pantallas base; si no llega, cada dueño
   de vertical arma su pantalla con los componentes.
