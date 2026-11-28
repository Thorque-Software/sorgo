# Plan de validación documental y OCR

> **Objetivo:** que Sorgo reciba los documentos del legajo, los lea con OCR,
> los normalice, los cruce entre sí y contra el viaje, y devuelva un semáforo
> **verde / amarillo / rojo** antes de que el camión llegue al silo.
>
> **Dueño:** Lautaro (motor, reglas y API). **Front:** Diego. **Modelo de
> datos/auth:** Ivon. **Viaje/ETA:** Gero.
>
> **Corte:** 16:30 para `main`; después sólo fixes de demo. **Demo:** 18:00.

El análisis funcional está en [validacion-documental.md](validacion-documental.md)
y el detalle del motor de Wade en [reuso-wade.md](reuso-wade.md). Este documento
es el plan de ejecución.

> **Estado (28/11 13:15):** Fases 1, 2 y 3 implementadas. El motor OCR está en
> `back/src/lib/ocr/`, la API de documentos en `back/src/modules/documents/`
> y las reglas/semáforo en `documents.validation.ts`.
> La key cargada es de OpenAI, así que el modo real usa `gpt-5.4-mini`;
> DeepSeek sigue soportado si se configura `DEEPSEEK_API_KEY`.
>
> **Prueba real:** 7/7 documentos detectados, campos críticos correctos,
> 6,3 s y ~12k tokens con `gpt-5.4-mini` sobre las muestras ficticias.
>
> **Robustez OCR (28/11 13:40):** corpus degradado en
> `docs/ejemplos-documentos/pruebas-ocr/` y benchmark `bun run ocr:bench`.
> Última corrida: 100% de campos en limpio y foto, 0 críticos sin revisión.
> El N° de CPE en baja resolución sigue siendo inestable y se deriva a
> revisión por el gate de resolución.
>
> **Prueba de API:** upload multipart, cola, normalización, consulta, descarga
> y validación con semáforo cubiertos por tests de integración con PostgreSQL.
>
> **Revisión manual:** implementada en `POST /documents/:id/review`; un
> amarillo aprobado habilita el QR y un rechazo bloquea el legajo.
>
> **Pendiente:** legajo agregado por camionero (`GET /drivers/:id/legajo`),
> que depende del módulo de drivers de Ivon.

## 1. Resultado esperado

Un flujo único:

```text
Subida de fotos/PDF
      ↓
OCR + detección de tipo de documento
      ↓
Normalización (fechas, dominio, CUIT, DNI, nombres)
      ↓
Reglas de vigencia y cruce
      ↓
Semáforo + checks explicables
      ↓
Legajo del camionero / vehículo / viaje
```

La salida no es “texto OCR”. Es un **expediente con estado**, donde cada
problema tiene un código, un campo, un documento y un responsable de resolverlo.

### Lo que sí entra

- DNI, licencia, cédula, seguro, VTV/RTO, CPE y cupo/turno.
- Extracción de campos críticos y confianza por documento.
- Vigencias calculadas contra la fecha del viaje.
- Cruces de identidad, vehículo, CPE y turno.
- Revisión manual cuando el OCR falla o la confianza es baja.
- Carga de imágenes y PDF; en el MVP, imágenes primero.

### Lo que no entra

- Validar autenticidad legal contra RENAPER, ANSV, DNRPA, AFIP o ARCA.
- Decodificar y validar el QR de la CPE contra ARCA.
- Biometría o reconocimiento facial.
- Documentos de empresa (AFIP, ART, F931, CNRT) en la primera pasada.
- Facturación, multi-tenant complejo o storage S3.

## 2. Reuso de Wade: qué copiamos y qué no

Wade ya resolvió la parte más costosa: prompt, schema Zod, lectura con
reintentos, normalización de fechas/dominio, fusión de cédula frente/dorso y
cálculo de vencimiento.

| Pieza de Wade | Uso en Sorgo | Acción |
|---|---|---|
| `src/vehicleDocs/schema.ts` | Contrato de extracción | Copiar y extender con `dni`, `vtv`, `cpe`, `cupo` |
| `src/vehicleDocs/prompt.ts` | Instrucciones al modelo | Copiar y agregar secciones nuevas |
| `src/vehicleDocs/reader.ts` | Llamada al modelo + reintentos | Copiar y desacoplar del agente de facturas |
| `src/vehicleDocs/normalize.ts` | Fechas, dominio, vencido, `no_detectados` | Copiar y generalizar |
| `src/invoice/agent/providers/openai.ts` | Cliente OpenAI-compatible | Copiar sólo el adapter mínimo |
| `src/invoice/file.ts` y `src/invoice/pdf.ts` | MIME y PDF a imágenes | Copiar/adaptar; PDF con `mutool` |
| `src/modules/vehicleDocument/` | Cola, storage y API | Reusar el patrón, no el módulo completo |
| `src/lib/argentinaDate.ts` | Fecha de Argentina | Copiar |

**No copiar:** el agente de facturas, la facturación, el modelo de tenant, S3,
la cola completa de facturas ni las tablas de Wade. Son dependencias que no
aportan al MVP.

### Extensiones al schema

Se mantienen los nombres `snake_case` de Wade. Tipos nuevos:

```text
dni:
  numero_dni, apellido, nombre, sexo, nacionalidad, ejemplar,
  fecha_nacimiento, fecha_emision, fecha_vencimiento,
  tramite_numero, of_identificacion

vtv:
  dominio, chasis, numero_certificado, fecha_inspeccion,
  fecha_vencimiento, planta, tipo_vehiculo, resultado

cpe:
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

cupo:
  codigo, fecha, banda_horaria, planta_codigo, localidad, provincia,
  cuit_transportista, empresa_transportista, chofer, dni_chofer,
  dominio_chasis, dominio_acoplado, producto, campania,
  numero_cpe, ctg, fecha_vencimiento_cpe, estado
```

Si el modelo no detecta un tipo, se informa en `no_detectados`. Si un campo no
figura, `null`. Si figura pero no se lee, `null` + `campos_ilegibles`.

## 3. Contrato de datos

### 3.1 Extracción

```json
{
  "documentos": [
    {
      "tipo": "dni",
      "pagina": 1,
      "confianza": 0.94,
      "campos_ilegibles": [],
      "datos": {
        "numero_dni": "30123456",
        "apellido": "PÉREZ",
        "nombre": "JUAN CARLOS",
        "fecha_vencimiento": "2030-08-31"
      }
    }
  ],
  "no_detectados": ["vtv"]
}
```

### 3.2 Resultado de validación

```json
{
  "semaforo": "amarillo",
  "apto": false,
  "checks": [
    {
      "code": "PATENTE_NO_COINCIDE",
      "severity": "error",
      "message": "La patente del acoplado no coincide con la CPE.",
      "field": "dominio_acoplado",
      "documento": "cpe",
      "esperado": "AC456DE",
      "obtenido": "AC456DF",
      "responsable": "transportista"
    }
  ]
}
```

`severity` puede ser `error`, `warning` o `info`.

- `error` → rojo.
- `warning` → amarillo.
- sin errores ni warnings → verde.
- OCR pendiente o fallido → `en_revision`.

Efecto en el turno:

| Semáforo | Turno | QR |
|---|---|---|
| `verde` | Se confirma | Habilitado |
| `amarillo` | Se confirma | Bloqueado hasta revisión |
| `rojo` | No se confirma | No se emite |
| `en_revision` | Queda pendiente | No se emite |

### 3.3 Códigos de check del MVP

| Código | Cuándo | Severidad |
|---|---|---|
| `DOC_FALTANTE` | Falta un documento obligatorio | error |
| `DOC_VENCIDO` | Licencia, seguro, VTV o DNI vencido | error |
| `OCR_BAJA_CONFIANZA` | Confianza < 0,80 en campo crítico | warning |
| `CAMPO_ILEGIBLE` | Campo crítico en `campos_ilegibles` | warning |
| `IDENTIDAD_NO_COINCIDE` | DNI, licencia y CPE no coinciden | error |
| `LICENCIA_CLASE_INCOMPATIBLE` | E1 vs. C1/C2/C3 según unidad | error |
| `PATENTE_NO_COINCIDE` | Cédula, seguro, VTV, CPE o turno | error |
| `SEGURO_NO_COINCIDE` | Póliza de otro dominio o vencida | error |
| `VTV_NO_APRUEBA` | Resultado distinto de aprobado | error |
| `CPE_ESTADO_INVALIDO` | Contingencia, anulada o rechazada | error |
| `CPE_VENCIDA` | Fecha de vencimiento pasada | error |
| `CPE_TURNO_NO_COINCIDE` | `N° Turno` ≠ turno del viaje | error |
| `CPE_PLANTA_NO_COINCIDE` | Planta/destino distinto | error |
| `CPE_CHOFER_NO_COINCIDE` | Nombre/CUIT del chofer distinto | error |
| `CPE_TRANSPORTISTA_NO_COINCIDE` | CUIT del transportista distinto | error |
| `CPE_PATENTE_NO_COINCIDE` | Chasis/acoplado distinto | error |
| `CPE_PESO_INCOHERENTE` | Peso bruto/neto incoherente | warning |
| `CPE_CAMPANIA_NO_COINCIDE` | Campaña distinta a la del viaje | error |
| `CPE_ESPECIE_NO_COINCIDE` | Especie distinta a la del viaje | warning |
| `CPE_DUPLICADA` | CTG/N° CPE ya usado | error |
| `CHASIS_NO_COINCIDE` | Chasis de cédula/seguro/VTV distinto | error / warning |
| `TITULAR_NO_COINCIDE` | Titular de cédula distinto del transportista | warning |
| `FORMATO_INVALIDO` | DNI, dominio, CTG o número de CPE con formato raro | warning |
| `CUIT_DIGITO_VERIFICADOR` | El CUIT tiene 11 dígitos pero no cierra el verificador | info |
| `CUPO_FECHA_NO_COINCIDE` | El cupo no es para la fecha del viaje | warning |
| `OCR_PENDIENTE` | La carga todavía se está procesando | warning |
| `REVISION_MANUAL` | El operador debe mirar el caso | warning |

## 4. Fases

Horarios de referencia: sábado 28/11, desde las 12:15. Son timeboxes, no una
promesa. Si una fase se pasa, se corta por el plan de corte de la sección 7.

### Fase 0 — Contrato y banco de pruebas (12:15–12:35)

**Objetivo:** que nadie espere a otro para empezar.

- [ ] Congelar `DocumentType`, `ExtractionResult`, `Check` y `Semaforo`.
- [ ] Definir los campos críticos por documento (los de la sección 3).
- [ ] Dejar el fixture JSON de los tres casos de demo: verde, amarillo y rojo.
- [ ] Agregar variables de entorno:
      `OPENAI_API_KEY` / `DEEPSEEK_API_KEY` (opcionales), `OCR_MODEL`,
      `OCR_MODE`, `OCR_MAX_PAGES`.
- [ ] Acordar con Diego el JSON de respuesta y con Ivon el `entityType` /
      `entityId`.

**Salida:** contratos escritos y un JSON de ejemplo que el front puede usar.

**Done:** el front puede maquetar sin que exista el OCR.

### Fase 1 — Motor OCR (12:35–14:05)

**Objetivo:** leer las siete muestras y devolver el JSON estable.

- [ ] Copiar/adaptar `schema.ts`, `prompt.ts`, `reader.ts` y `normalize.ts` de
      Wade a `back/src/lib/ocr/`.
- [ ] Agregar `dni`, `vtv`, `cpe` y `cupo` al schema y al prompt.
- [ ] Mantener las reglas de Wade: fechas `YYYY-MM-DD`, dominio normalizado,
      `null` para faltantes, `campos_ilegibles`, confianza 0–1.
- [x] Implementar adapter OpenAI-compatible mínimo (DeepSeek) y modo `mock`.
- [ ] Normalizar además: CUIT (11 dígitos), DNI (7–8 dígitos), nombres
      (mayúsculas, sin acentos), patentes y `N° Turno`.
- [ ] Fusionar cédula frente/dorso y calcular `vencido`/`no_detectados`.
- [ ] CLI local: `bun run ocr -- <archivos>` para probar sin API.
- [ ] Tests unitarios de normalización y schema; sin llamadas reales.

**Salida:** comando que toma las imágenes de `docs/ejemplos-documentos/` y
devuelve la extracción.

**Done:** las muestras ficticias devuelven los campos críticos del ground truth
o `null` + `campos_ilegibles`. Si el prompt único confunde CPE con cupo, se
separa la CPE en una segunda llamada.

**Riesgo:** un solo prompt con siete documentos puede ser demasiado. Plan B:
`driverDocs` (DNI + licencia), `vehicleDocs` (cédula + seguro + VTV) y `cpe`
(CPE + cupo), tres llamadas sobre las mismas páginas.

### Fase 2 — Carga, storage y cola (14:05–15:05)

**Objetivo:** que un archivo subido se procese y se pueda consultar.

- [x] Agregar `multer` y tipos.
- [x] Tablas `document_batches` y `documents`; migración Drizzle.
- [x] Storage local `back/files/documents/`, sin exposición pública.
- [x] Límites: 10 archivos, 10 MB por archivo, MIME permitido.
- [x] `POST /documents` → 202 con `id` y `status: "queue"`.
- [x] Worker: procesa la cola al recibir y barre pendientes cada 30 s.
- [x] `GET /documents/:id` → estado, documentos y archivos.
- [x] `GET /documents` → filtros por entidad y estado.
- [ ] PDF: `mutool` en el Dockerfile; por ahora se acepta y falla con un
  mensaje claro para derivar a revisión manual.

**Salida:** subir una muestra, ver `processing` y después `done`.

**Done:** el flujo funciona con imágenes; un archivo inválido queda `failed`
sin tumbar el proceso. Probado con tests de integración.

### Fase 3 — Reglas y semáforo (15:05–16:05)

**Objetivo:** que la salida sea una decisión, no un JSON.

- [x] Contexto validado con Zod: viaje, vehículo, camionero, transportista.
- [x] Reglas de vigencia contra la fecha del viaje.
- [x] Reglas de identidad: DNI ↔ licencia ↔ CPE.
- [x] Reglas de vehículo: cédula ↔ seguro ↔ VTV ↔ CPE ↔ turno.
- [x] Reglas de CPE: estado, vencimiento, planta, especie, campaña, pesos.
- [x] Regla de licencia: E1 para articulado; C1/C2/C3 para rígido.
- [x] Duplicados por CTG/N° CPE.
- [x] `semaforo`, `apto` y `puedeEmitirQr` calculados con los checks.
- [x] `POST /documents/:id/review` para aprobar/rechazar a mano.
- [ ] `GET /drivers/:id/legajo` (o el equivalente que defina Ivon).

**Done:** los tres fixtures dan verde, amarillo y rojo; cada check explica
campo, documento y responsable.

### Fase 4 — Integración con turno y QR (16:05–16:35)

**Objetivo:** que la documentación bloquee o habilite el QR.

- [ ] El servicio de turnos consulta `legajo.semaforo` antes de confirmar.
- [ ] `verde` → QR habilitado.
- [ ] `amarillo` → turno sí, QR bloqueado hasta revisión.
- [ ] `rojo` → no se confirma turno.
- [ ] Si el módulo de Ivon no está listo, se usa el estado del seed.

**Done:** el operador ve el semáforo y el QR respeta el estado.

### Fase 5 — Front (paralelo, 13:30–16:30)

**Objetivo:** que se vea y se pueda usar.

- [ ] Pantalla de documentos del camionero: subir, ver estado, confianza y
      campos extraídos.
- [ ] Tarjetas por documento con semáforo y motivo.
- [ ] Formulario manual para corregir un campo observado.
- [ ] Pantalla de revisión del operador: imagen, datos, checks y aprobar/rechazar.
- [ ] Estados de carga, error y OCR no disponible.

**Done:** se puede cargar una muestra, ver el resultado y resolver un amarillo.

### Fase 6 — QA, seed y demo (16:35–17:30)

**Objetivo:** que no falle en el escenario que se va a mostrar.

- [ ] Seed reproducible con legajo verde, amarillo y rojo.
- [ ] Casos: todo bien, patente distinta, VTV vencida, OCR caído, CPE sin turno.
- [ ] Verificar que no se commiteen datos reales.
- [ ] Deploy y prueba en el onebox.
- [ ] Ensayo completo con Diego e Ivon.

**Done:** demo de 5 minutos sin depender de una API externa.

## 5. Arquitectura propuesta

```text
back/src/
  lib/ocr/
    schema.ts          # tipos y discriminated union
    prompt.ts          # prompt de Wade + extensiones
    reader.ts          # llamada + reintentos
    normalize.ts       # fechas, dominio, CUIT, nombres
    provider.ts        # OpenAI-compatible / mock
    pdf.ts             # PDF -> páginas
  modules/documents/
    documents.schema.ts       # Drizzle
    documents.repository.ts
    documents.service.ts      # upload, cola, consulta, review
    documents.controller.ts
    documents.routes.ts
    documents.validator.ts
    rules/
      checks.ts       # catálogo de reglas
      semaforo.ts     # error/warning -> estado
      context.ts      # viaje + documentos
```

La regla de oro: **el motor OCR no conoce HTTP, la base ni el turno**. Recibe
páginas y devuelve extracción. Las reglas reciben extracción + contexto y
devuelven checks. El módulo HTTP sólo adapta.

### 5.1 Tablas mínimas

| Tabla | Campos clave | Para qué |
|---|---|---|
| `document_batches` | id, publicId, uploadedBy, entityType, entityId, status, pageCount, error, rawResult, createdAt | Una subida y su estado de procesamiento |
| `documents` | id, batchId, tipo, datos, confianza, camposIlegibles, vigencia, estado, revisadoPor, revisadoAt | Un documento detectado dentro de la subida |

`document_batches.status`: `queue`, `processing`, `done`, `failed`.
`documents.estado`: `detectado`, `observado`, `aprobado`, `rechazado`.
El estado del legajo (`sin_documentos`, `en_revision`, `habilitado`,
`observado`, `rechazado`, `vencido`) se calcula, no se guarda duplicado.

### 5.2 API implementada

| Método | Ruta | Para qué |
|---|---|---|
| `POST` | `/documents` | Multipart campo `files`; acepta `entityType`, `entityId` y `referencia`. Responde `202`. |
| `GET` | `/documents` | Lista con `status`, `entityType`, `entityId`, `page`, `pageSize`. |
| `GET` | `/documents/:id` | Estado, documentos normalizados, validación y metadata de archivos. |
| `POST` | `/documents/:id/validate` | Cruza documentos y contexto; guarda y devuelve el semáforo. |
| `POST` | `/documents/:id/review` | Aprueba o rechaza el legajo o un documento puntual. |
| `GET` | `/documents/:id/files/:index` | Descarga autenticada del archivo original. |

```bash
curl -X POST http://localhost:3001/documents \
  -H "Authorization: Bearer $TOKEN" \
  -F "entityType=driver" \
  -F "entityId=1" \
  -F "files=@dni.png"
```

## 6. Estrategia de OCR

### Modelo

- OpenAI: `https://api.openai.com/v1`, default `gpt-5.4-mini`.
- DeepSeek: `https://api.deepseek.com`, default `deepseek-flash`.
- `OCR_MODE=auto` detecta el proveedor por la key: primero DeepSeek, después
  OpenAI; si no hay ninguna, mock.
- `OCR_MODE=mock` para tests y demo sin key.
- `OCR_MODE=openai` o `deepseek` fuerza el proveedor.
- Si no hay key del proveedor forzado, el servicio no falla: queda
  `en_revision`.

### Prompt

Se parte del prompt de Wade y se agregan tres bloques:

1. **DNI**: frente y dorso; número, nombre, apellido, vencimiento.
2. **CPE**: secciones A–G; CTG, N° CPE, N° Turno, CUITs, dominios, planta,
   especie, campaña y pesos.
3. **VTV**: dominio, certificado, inspección, vencimiento y resultado.

Se mantienen las reglas que ya funcionan: no inventar, no completar con otro
documento, `null` si no figura, `campos_ilegibles` si no se lee, fechas ISO y
dominio normalizado.

### PDF

- `mutool draw -r 300` para convertir páginas a PNG (como Wade).
- Se agrega `mupdf-tools` al Dockerfile del back.
- Si el entorno local no lo tiene, se aceptan imágenes y se avisa.
- Límite de 10 páginas leídas por carga.

## 7. Plan de corte

Si el tiempo no alcanza, se recorta en este orden:

1. **PDF**: se usa imagen/JPEG para la demo.
2. **VTV**: se valida a mano o con dato del seed.
3. **Cupo separado**: se usa `numero_turno` de la CPE.
4. **Revisión manual en el front**: se muestra el JSON y un botón de aprobar.
5. **OCR real**: se usa `mock` con la extracción de las muestras.
6. **Reglas de CPE**: se muestran los campos y se valida patente + turno.

**No se corta:** la carga de documentos, el estado del legajo, el semáforo, la
posibilidad de revisión manual y la relación con el QR.

## 8. Pruebas y criterio de aceptación

### Unitarias

- Fechas: `05/10/2026`, `5 OCT 2026`, ISO, inválidas.
- Dominio: `AB 123 CD` → `AB123CD`.
- CUIT: válido, inválido, con guiones.
- DNI: 7/8 dígitos, con puntos.
- Nombres: acentos, mayúsculas, orden apellido/nombre.
- Licencia: E1 para articulado; C1/C2/C3 para rígido.
- Semáforo: error → rojo; warning → amarillo; limpio → verde.

### Con muestras

| Caso | Resultado esperado |
|---|---|
| Las siete muestras ficticias | Verde, campos críticos completos |
| CPE con patente de acoplado cambiada | Rojo, `CPE_PATENTE_NO_COINCIDE` |
| VTV vencida | Rojo, `DOC_VENCIDO` |
| Foto borrosa de licencia | Amarillo, `OCR_BAJA_CONFIANZA` |
| CPE sin `N° Turno` | Amarillo, `CAMPO_ILEGIBLE` o `DOC_FALTANTE` |
| Sin `OPENAI_API_KEY` ni `DEEPSEEK_API_KEY` | `en_revision`, no rompe |

### Medición

Para cada muestra, comparar los campos críticos contra el ground truth de
[`ejemplos-documentos/README.md`](ejemplos-documentos/README.md). No hace falta
medir todos los campos: alcanza con los que bloquean el ingreso.

## 9. Demo

1. El camionero sube DNI, licencia, cédula, seguro, VTV y CPE.
2. Se ve el progreso: “leyendo 7 documentos”.
3. Aparece el legajo con semáforo **verde** y los campos extraídos.
4. Se muestra un caso **amarillo**: el acoplado no coincide; el operador ve
   sólo ese campo y lo corrige.
5. Se muestra un caso **rojo**: VTV vencida; no se emite QR.
6. El operador escanea el QR del caso verde y da ingreso.

## 10. Decisiones abiertas

1. **Proveedor:** OpenAI (`gpt-5.4-mini`) con la key cargada en el entorno.
   DeepSeek (`deepseek-flash`) queda soportado con `DEEPSEEK_API_KEY`; el
   cliente es OpenAI-compatible y sólo cambia la base URL y el modelo.
2. **Key en el onebox:** si no se puede cargar, la demo usa `mock` y el flujo
   sigue.
3. **Entidad del legajo:** `driverId` / `vehicleId` / `tripId` los define Ivon.
   Mientras tanto, el endpoint acepta `entityType` y `entityId` genéricos.
4. **PDF:** si `mutool` no está en el deploy, la demo usa JPEG/PNG.

## 11. Primeros 30 minutos

1. Crear `back/src/lib/ocr/` con los tipos y el schema extendido.
2. Copiar el prompt de Wade y agregar DNI/CPE/VTV.
3. Copiar `normalize.ts` y agregar CUIT/DNI/nombres.
4. Armar el modo `mock` con la extracción de las muestras.
5. Correr el CLI contra `dni.png`, `licencia.png` y `cpe.png`.
6. Recién después conectar la API y la base.

Si el paso 5 no devuelve los campos críticos, no seguir con la API: primero se
arregla el prompt/schema. La API es lo más fácil de rehacer; el contrato de
extracción no.
