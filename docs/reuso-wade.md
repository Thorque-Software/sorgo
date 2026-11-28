# Reuso del motor de documentos de Wade

Wade ya tiene implementada una lectura de documentos de vehículo con LLM:
detecta **licencia de conducir**, **seguro** y **cédula verde**, extrae los
campos, calcula vencimientos y devuelve confianza y campos ilegibles. En Sorgo
no hace falta empezar de cero: se puede reutilizar el motor y extenderlo con
**DNI**, **CPE** y **cupo/turno**.

Repositorio: `/home/teti/Archivos/Thorque/wade/wade-back`

El plan de implementación por fases está en
[plan-validacion.md](plan-validacion.md).

## 1. Qué existe hoy

| Pieza | Archivo | Qué hace |
|---|---|---|
| Prompt | `src/vehicleDocs/prompt.ts` | Instruye al modelo: detectar licencia, seguro y cédula; transcribir solo lo impreso; no inventar; marcar campos ilegibles; fechas `YYYY-MM-DD`; dominio normalizado |
| Schema | `src/vehicleDocs/schema.ts` | Zod con `licencia`, `seguro`, `cedula_verde` y `otro`; tipos y contrato |
| Reader | `src/vehicleDocs/reader.ts` | Manda las páginas al modelo, valida JSON con Zod y reintenta hasta 3 veces con feedback de errores |
| Normalize | `src/vehicleDocs/normalize.ts` | Normaliza fechas/dominio, fusiona frente y dorso de la cédula, calcula `vencido` y `no_detectados` |
| Engine | `src/vehicleDocs/index.ts` | Prepara PDFs/fotos, guarda páginas, lee hasta 10 páginas, guarda extracción cruda |
| Módulo | `src/modules/vehicleDocument/` | API asincrónica: `POST /vehicle-documents`, cola, listado, detalle, storage, facturación |
| Seeder | `seeders/vehicleDocument.seeder.ts` | Cargas de demo con licencia/seguro/cédula ficticios |
| Spec | `wade-front-web/specs/004-vehicle-documents/plan.md` | Contrato de API, campos y reglas |
| Ejemplos reales | `/home/teti/Archivos/Thorque/wade/licenciasData/` | Fotos/PDF de licencia, seguro y cédula para prueba manual |

## 2. Campos que ya extrae Wade

### Licencia

```text
numero_licencia, nombre, apellido, direccion, localidad,
clase, fecha_nacimiento, fecha_otorgamiento, fecha_vencimiento
```

### Seguro

```text
dominio, polizas[], compania, asegurado,
fecha_inicio, fecha_vencimiento,
marca, modelo, motor, chasis
```

### Cédula verde

```text
numero_cedula, dominio, marca, modelo, tipo, uso,
chasis, motor, vencimiento, sin_vencimiento, condicion,
titular, documento_titular
```

### Metadatos por documento

```text
tipo, pagina, confianza (0..1), campos_ilegibles[], vencido
```

Reglas que ya resuelve:

- Fechas en `YYYY-MM-DD` (convierte `05/10/2026`, `5 OCT 2026`, etc.).
- Dominio en mayúsculas, sin espacios ni guiones (`AB 123 CD` → `AB123CD`).
- Frente y dorso de la cédula se fusionan en un solo documento.
- `vencido` se calcula contra la fecha de Argentina, no lo decide el LLM.
- Si un dato no figura: `null`. Si figura pero no se lee: `null` +
  `campos_ilegibles`.
- Si no detecta un tipo, lo informa en `no_detectados`.
- Confianza baja (< 80%) se puede marcar para revisión.

## 3. Qué falta para Sorgo

Wade hoy **no** detecta:

- **DNI** (solo lo manda a `otro`).
- **CPE** (Carta de Porte Electrónica).
- **Cupo/turno** como documento separado.

Para Sorgo hay que extender el schema y el prompt, no reemplazar el motor.

### 3.1 DNI

Agregar un tipo `dni` con:

```text
numero_dni, apellido, nombre, sexo, nacionalidad, ejemplar,
fecha_nacimiento, fecha_emision, fecha_vencimiento,
tramite_numero, of_identificacion
```

El DNI argentino tiene:

- Frente: apellido, nombre, sexo, nacionalidad, ejemplar, fecha de nacimiento,
  fecha de emisión, fecha de vencimiento, número de documento, trámite N°,
  oficina identificadora, firma, código de barras/PDF417.
- Dorso: domicilio, lugar de nacimiento, y otros datos según el ejemplar.

Para el ingreso al silo, los campos críticos son: **número de DNI, apellido,
nombre, fecha de vencimiento** (si tiene) y que coincidan con la licencia y la
CPE.

### 3.2 CPE

La CPE no es una tarjeta: es un formulario de una página con secciones A–G.
Agregar un tipo `cpe` con:

```text
numero_cpe, ctg, fecha_emision, fecha_vencimiento,
titular_carta_de_porte, remitente_comercial_productor,
destinatario, destino, planta_codigo, planta_direccion,
localidad_destino, provincia_destino,
empresa_transportista, cuit_transportista,
chofer, cuit_chofer,
dominio_chasis, dominio_acoplado,
grano_especie, tipo_grano, campania,
peso_bruto_kg, peso_tara_kg, peso_neto_kg,
procedencia_localidad, procedencia_provincia, renspa,
fecha_partida, km_a_recorrer, tarifa,
numero_turno, fecha_arribo, fecha_descarga,
contingencia, desactivacion,
declaracion_fumigacion, estado
```

Campos críticos para el silo:

- `numero_cpe`, `ctg`, `fecha_emision`, `fecha_vencimiento`.
- `cuit_transportista`, `cuit_chofer`.
- `dominio_chasis`, `dominio_acoplado`.
- `planta_codigo`, `localidad_destino`, `provincia_destino`.
- `grano_especie`, `campania`, `peso_bruto_kg`, `peso_tara_kg`.
- `numero_turno` (el cupo).
- `estado` / `contingencia`.

### 3.3 Cupo / turno

En la CPE real el cupo aparece como **`N° Turno`** (por ejemplo
`NM32009999`), no como un documento aparte. Para Sorgo:

- Si el viaje tiene CPE, el cupo se lee de `numero_turno`.
- Si la planta usa un cupo externo (STOP u otro), se agrega un tipo
  `cupo` con: `codigo`, `fecha`, `banda_horaria`, `planta_codigo`,
  `dominio`, `estado`.
- No inventar un formato: el código es alfanumérico y lo asigna la
  plataforma/planta.

## 4. Cómo reutilizarlo en Sorgo

### 4.1 Camino corto (recomendado para el hackathon)

1. Copiar/adaptar `src/vehicleDocs/` a `back/src/vehicleDocs/`.
2. Mantener el mismo contrato de `licencia`, `seguro`, `cedula_verde`.
3. Agregar `dni` y `cpe` al `extraccionSchema` y al prompt.
4. Reutilizar `splitPDFPages`, storage y la cola del módulo
   `vehicleDocument` (o una versión simplificada).
5. Agregar reglas de cruce de Sorgo **después** de la extracción:
   - DNI ↔ licencia ↔ CPE (nombre, DNI/CUIT).
   - Cédula ↔ seguro ↔ CPE (patente chasis/acoplado).
   - CPE ↔ turno (N° Turno).
   - CPE ↔ viaje (origen, destino, planta, especie, campaña, kilos).
6. Guardar el resultado como legajo (`documents` + `ocrJson`) y calcular
   `habilitado` / `observado` / `rechazado`.

### 4.2 Camino largo (si se quiere separar)

- Mantener Wade como servicio externo y llamarlo por API para licencia,
  seguro y cédula.
- En Sorgo, leer DNI/CPE con un segundo lector.
- No conviene: duplica storage, cola y facturación; para el hackathon es
  más simple extender el motor.

## 5. Mapeo Wade → Sorgo

| Wade | Sorgo | Uso |
|---|---|---|
| `licencia.datos.numero_licencia` | `driver.licenseNumber` | Identidad y habilitación |
| `licencia.datos.clase` | `driver.licenseClass` | C1/C2/C3 vs E1 |
| `licencia.datos.fecha_vencimiento` | `driver.licenseExpiry` | Bloqueo por vencimiento |
| `seguro.datos.dominio` | `vehicle.dominio` | Cruce con cédula/CPE |
| `seguro.datos.polizas` | `vehicle.insurancePolicies` | Registro |
| `seguro.datos.fecha_vencimiento` | `vehicle.insuranceExpiry` | Bloqueo |
| `cedula_verde.datos.dominio` | `vehicle.dominio` | Cruce |
| `cedula_verde.datos.chasis` | `vehicle.chassis` | Cruce con VTV/CPE |
| `cedula_verde.datos.titular` | `vehicle.owner` | Coincidencia con transportista |
| `cedula_verde.datos.vencimiento` | `vehicle.registrationExpiry` | Alerta |
| `cpe.numero_cpe` | `trip.cpeNumber` | Validación |
| `cpe.ctg` | `trip.ctg` | Validación |
| `cpe.numero_turno` | `trip.turnoCode` | Cupo |
| `cpe.dominio_chasis/acoplado` | `trip.patente/patenteAcoplado` | Cruce |
| `cpe.cuit_chofer` | `driver.cuit` | Cruce |
| `cpe.planta_codigo` | `silo.plantCode` | Cruce |
| `cpe.campania` | `trip.campaign` | Validación |
| `cpe.peso_bruto/tara/neto` | `trip.weights` | Balanza |

## 6. Ejemplos y pruebas

### 6.1 Ejemplos reales

En `/home/teti/Archivos/Thorque/wade/licenciasData/` hay fotos y PDFs de
licencia, seguro y cédula. Son **datos reales**: no copiar a `docs/` ni a
tests públicos. Usarlos solo para prueba manual local.

En `docs/ejemplos-documentos/muestras-ficticias/` están las versiones
ficticias para el repo y para la demo.

### 6.2 Ejemplo real de CPE

El equipo subió un ejemplo real de ARCA a
`docs/ejemplos-documentos/WhatsApp Image 2026-11-28 at 11.42.22 AM.jpeg`
(archivo local, ignorado por git). Muestra el layout real:

- `ARCA` + “Carta de Porte Electrónica Automotor”.
- `CTG` y `N° CPE` (formato `00000-00009999`).
- Secciones A–G.
- `N° Turno` (`NM32009999`) en la sección G.
- Pesos bruto/tara/neto, campaña `2526`, RENSPA, N° de planta, dominios,
  partida, km, tarifa, fechas de arribo/descarga, firmas y código de barras.

La muestra ficticia `cpe.png` sigue ese layout, con datos inventados. Para el
cupo separado se agregó `cupo.png`, una composición ficticia basada en el
Formulario de Asignación de Cupo de Descarga (Res. 25/13) y el sistema STOP.

### 6.3 Casos de prueba

- Licencia vertical y horizontal, con y sin foto.
- Cédula frente y dorso en la misma carga.
- Cédula con “SIN VENCIMIENTO”.
- Seguro con varias pólizas.
- DNI con fecha de vencimiento y sin ella.
- CPE con `N° Turno` y sin él.
- CPE con contingencia.
- Documento rotado, con brillo, sombra o baja resolución.
- Datos que no coinciden entre documentos (para probar las reglas de Sorgo).

## 7. Riesgos

- **Datos reales en el repo:** no commitear `licenciasData/` ni el ejemplo
  real de CPE. Usar las muestras ficticias.
- **Confianza del modelo:** no pasar a verde un campo crítico con confianza
  baja; derivar a revisión.
- **CPE cambia:** el layout puede variar por campaña/plataforma. El schema
  debe tolerar campos faltantes y no romper.
- **Cupo:** el `N° Turno` no siempre está en la CPE; si la planta usa otro
  sistema, modelarlo como documento/atributo separado.
- **Legal:** el OCR no valida autenticidad; solo extrae y cruza datos.
