# Ejemplos de documentos para OCR

Esta carpeta reúne:

1. **Muestras ficticias** generadas para probar el OCR sin usar datos
   personales.
2. **Referencias oficiales** para entender qué campos tiene cada documento.
3. **Un ejemplo real de CPE** aportado por el equipo, solo como referencia
   local.
4. **Variantes degradadas y casos de prueba** en
   [`pruebas-ocr/`](pruebas-ocr/README.md) para medir robustez.

> **Aviso:** las imágenes de `muestras-ficticias/` no son documentos oficiales,
> no acreditan identidad, titularidad, seguro ni aptitud técnica. Tienen marca
> de agua “FICTICIO” y datos inventados. Sirven solo para desarrollo y demo.

## Muestras ficticias

| Documento | Imagen | Uso en Sorgo |
|---|---|---|
| DNI (frente) | [`dni.png`](muestras-ficticias/dni.png) | Identidad del chofer |
| Licencia Nacional de Conducir | [`licencia.png`](muestras-ficticias/licencia.png) | Habilitación y categoría |
| Cédula del automotor | [`cedula.png`](muestras-ficticias/cedula.png) | Vehículo y patente |
| Seguro automotor | [`seguro.png`](muestras-ficticias/seguro.png) | Cobertura y vigencia |
| VTV / RTO | [`vtv.png`](muestras-ficticias/vtv.png) | Aptitud técnica |
| Carta de Porte Electrónica | [`cpe.png`](muestras-ficticias/cpe.png) | Carga, origen/destino, patente, chofer, cupo |
| Cupo / turno | [`cupo.png`](muestras-ficticias/cupo.png) | Código, banda, planta, patente |

### DNI

![DNI ficticio](muestras-ficticias/dni.png)

**Campos esperados:** apellido, nombre, sexo, nacionalidad, ejemplar, fecha de
nacimiento, fecha de emisión, fecha de vencimiento, número de documento,
trámite N° y oficina identificadora.

**Validaciones:** formato de DNI (7–8 dígitos), nombre y apellido presentes,
coincidencia con licencia y CPE, foto legible. El DNI argentino puede no tener
vencimiento; si lo tiene, se controla.

### Licencia Nacional de Conducir

![Licencia ficticia](muestras-ficticias/licencia.png)

**Campos esperados:** apellido/s, nombre/s, número de licencia, clase/s,
fecha de nacimiento, fecha de otorgamiento, fecha de vencimiento, domicilio,
localidad, firma.

**Validaciones:** vigencia, clase compatible con el vehículo (C1/C2/C3 para
rígido, E1 para articulado), restricciones, coincidencia de nombre y DNI.

### Cédula del automotor

![Cédula ficticia](muestras-ficticias/cedula.png)

**Campos esperados:** número de cédula, dominio, marca, modelo, tipo, uso,
chasis, motor, vencimiento / “sin vencimiento”, condición, titular y documento
del titular. En un articulado también está la cédula del acoplado.

**Validaciones:** patente contra seguro, VTV y CPE; titular contra
transportista; chasis contra VTV; que el acoplado declarado sea el físico.

### Seguro automotor

![Seguro ficticio](muestras-ficticias/seguro.png)

**Campos esperados:** aseguradora, póliza(s), certificado, asegurado, CUIT,
vehículo/patente, cobertura, vigencia desde/hasta, cuota, medio de pago,
marca, modelo, motor y chasis.

**Validaciones:** vigencia, patente, cobertura, comprobante de pago. Si la
planta lo exige, ART o seguro de accidentes personales del personal.

### VTV / RTO

![VTV ficticia](muestras-ficticias/vtv.png)

**Campos esperados:** dominio, chasis, número de certificado, fecha de
inspección, vencimiento, planta, tipo de vehículo, resultado.

**Validaciones:** vigencia, patente, chasis, resultado “APROBADO”, que esté
el chasis y el acoplado.

### Carta de Porte Electrónica

![CPE ficticia](muestras-ficticias/cpe.png)

**Campos esperados (layout ARCA):**

- `CTG` y `N° CPE` (formato `00000-00009999`).
- Fecha de emisión y vencimiento (con hora).
- Sección A: titular, remitente comercial, destinatario, destino, empresa
  transportista, flete pagador, chofer, intermediario.
- Sección B: grano/especie, tipo, campaña (`2526`), declaración de calidad,
  peso bruto, tara y neto.
- Sección C: procedencia (localidad, provincia, RENSPA, latitud/longitud).
- Sección D: destino (N° de planta, dirección, localidad, provincia).
- Sección E: dominios (chasis y acoplado), partida, km, tarifa.
- Sección F: contingencias / desactivación.
- Sección G: fecha de arribo, pesos, localidad, provincia, **N° Turno**,
  fecha de descarga.
- Declaración de fumigación, firmas, código de barras y QR.

**Validaciones:** estado activo, vigencia, CUITs, patente, chofer, planta,
especie, campaña, kilos, N° Turno, que no esté duplicada o usada.

**Sobre el cupo:** en la CPE real el cupo aparece como **`N° Turno`** en la
sección G (por ejemplo `NM32009999`), no como un documento aparte. Si la
planta usa el Formulario de Asignación de Cupo de Descarga (Res. 25/13) o un
comprobante propio de STOP, se modela como documento `cupo` separado.

### Cupo / turno

![Cupo ficticio](muestras-ficticias/cupo.png)

**Campos esperados:** código de turno (alfanumérico), fecha, banda horaria,
establecimiento/planta, localidad, provincia, CUIT y empresa transportista,
chofer y DNI, patente del chasis y del acoplado, producto, campaña, N° CPE,
CTG, vencimiento de la CPE, estado.

**Validaciones:** que el código exista, que sea para esa planta/fecha/banda,
que la patente y el chofer coincidan con la CPE, que no esté usado.

**Aviso:** esta muestra es una **composición ficticia** basada en el
Formulario de Asignación de Cupo de Descarga (Res. 25/13) y en el sistema
STOP. No es una réplica exacta de un formulario oficial. Si el equipo
consigue un ejemplo real, reemplazarla.

## Ejemplo real de ARCA

El equipo subió un ejemplo real de CPE a:

`docs/ejemplos-documentos/WhatsApp Image 2026-11-28 at 11.42.22 AM.jpeg`
(ignorado por git).

Es un archivo **local con datos reales** (CUITs, empresas, chofer, patente).
No debe publicarse ni commitearse. Se usa solo para comparar layout y campos.
La muestra `cpe.png` sigue ese layout con datos inventados.

Diferencias que dejó el ejemplo real:

- La CPE es un formulario **vertical** de una página, con secciones A–G.
- El número de CPE tiene formato `00000-00009999`; el `CTG` es un número
  aparte (en la muestra ficticia, `10987654321`).
- La vigencia se calcula por km/transporte: no siempre son 5 días; en un
  viaje de 490 km puede vencer ~36 h después de la emisión.
- La campaña se informa como `2526`, no `2025/2026`.
- El cupo es `N° Turno` (en la muestra ficticia, `NM32009999`).
- Los pesos bruto/tara/neto están en la sección B; la descarga y el N° Turno
  en la sección G.
- Hay firmas del perito recibidor y del destinatario/entregador, y código de
  barras al pie.

## Ground truth para probar OCR

Estos son los valores que debería devolver el motor para cada muestra. Sirven
para medir precisión campo por campo, comparando el JSON de salida contra estas
tablas **después de la normalización**:

- Fechas en ISO (`YYYY-MM-DD`), sin hora.
- DNI, CUIT y números de teléfono sin puntos ni guiones.
- Dominios sin espacios ni guiones (`AB123CD`).
- Nombres y textos en mayúsculas, con espacios colapsados.
- Pesos como número entero (`45.000 kg` → `45000`).
- `null` cuando el dato no está impreso.

La versión machine-readable de estas tablas está en
[`pruebas-ocr/ground-truth.json`](pruebas-ocr/ground-truth.json) y es la que usa
el benchmark `bun run ocr:bench`.

> **Atención:** el mock de `back/src/lib/ocr/mock.ts` **no es** el ground truth
> de estas imágenes. Sus fixtures sirven para probar el circuito y tienen
> diferencias con lo impreso (por ejemplo, el seguro del mock vence
> `2027-01-01` y el de la imagen `2026-12-31`). Para medir precisión real, usar
> las tablas de abajo.

### DNI

| Campo | Valor esperado |
|---|---|
| numero_dni | `30123456` |
| apellido | `PÉREZ` |
| nombre | `JUAN CARLOS` |
| sexo | `M` |
| nacionalidad | `ARGENTINA` |
| ejemplar | `A` |
| fecha_nacimiento | `1985-03-12` |
| fecha_emision | `2022-06-01` |
| fecha_vencimiento | `2032-06-01` |
| tramite_numero | `00570060060` |
| of_identificacion | `0070` |

### Licencia Nacional de Conducir

| Campo | Valor esperado |
|---|---|
| numero_licencia | `30123456` |
| nombre | `JUAN CARLOS` |
| apellido | `PÉREZ` |
| direccion | `BV. OROÑO 1234` |
| localidad | `ROSARIO, SANTA FE` |
| clase | `E1` |
| fecha_nacimiento | `1985-03-12` |
| fecha_otorgamiento | `2024-01-01` |
| fecha_vencimiento | `2027-12-31` |

### Cédula del automotor

| Campo | Valor esperado |
|---|---|
| numero_cedula | `AYP85863` |
| dominio | `AB123CD` |
| marca | `SCANIA` |
| modelo | `R450 A6X2` |
| tipo | `CAMIÓN` |
| uso | `CARGA` |
| chasis | `9BSR4X20001234567` |
| motor | `DC13-123456` |
| vencimiento | `null` |
| sin_vencimiento | `true` |
| condicion | `ORIGINAL` |
| titular | `TRANSPORTE LOS PRIMOS S.A.` |
| documento_titular | `30712345678` |

### Seguro automotor

| Campo | Valor esperado |
|---|---|
| dominio | `AB123CD` |
| polizas | `["123456789", "CERT-2026-001"]` |
| fecha_inicio | `2026-01-01` |
| fecha_vencimiento | `2026-12-31` |
| compania | `ASEGURADORA DEMO S.A.` |
| asegurado | `TRANSPORTE LOS PRIMOS S.A.` |
| marca | `SCANIA` |
| modelo | `R450 A6X2` |
| motor | `DC13-123456` |
| chasis | `9BSR4X20001234567` |

### VTV / RTO

| Campo | Valor esperado |
|---|---|
| dominio | `AB123CD` |
| chasis | `9BSR4X20001234567` |
| numero_certificado | `VTV-987654` |
| fecha_inspeccion | `2026-05-15` |
| fecha_vencimiento | `2027-05-15` |
| planta | `VTV DEMO ROSARIO` |
| tipo_vehiculo | `CAMIÓN / ACOPLADO` |
| resultado | `APROBADO` |

### Carta de Porte Electrónica

| Campo | Valor esperado |
|---|---|
| numero_cpe | `00000-00009999` |
| ctg | `10987654321` |
| fecha_emision | `2026-11-28` |
| fecha_vencimiento | `2026-11-29` |
| titular_carta_de_porte | `ACOPIO DEMO S.A.` |
| remitente_comercial_productor | `PRODUCTOR DEMO` |
| destinatario | `SILO GRAN ROSARIO S.A.` |
| destino | `SILO GRAN ROSARIO · 20573` |
| planta_codigo | `20573` |
| planta_direccion | `RUTA N° 21, KM 277` |
| localidad_destino | `PÉREZ` |
| provincia_destino | `SANTA FE` |
| empresa_transportista | `TRANSPORTE LOS PRIMOS S.A.` |
| cuit_transportista | `30712345678` |
| chofer | `PÉREZ, JUAN CARLOS` |
| cuit_chofer | `20301234563` |
| dominio_chasis | `AB123CD` |
| dominio_acoplado | `AC456DE` |
| grano_especie | `SOJA` |
| tipo_grano | `SOJA` |
| campania | `2526` |
| peso_bruto_kg | `45000` |
| peso_tara_kg | `15000` |
| peso_neto_kg | `30000` |
| procedencia_localidad | `PÉREZ` |
| procedencia_provincia | `SANTA FE` |
| renspa | `1234567890` |
| fecha_partida | `2026-11-28` |
| km_a_recorrer | `95` (sin normalizar) |
| tarifa | `50.000` (sin normalizar) |
| numero_turno | `NM32009999` |
| fecha_arribo | `null` |
| fecha_descarga | `null` |
| contingencia | `null` (impreso `-`) |
| desactivacion | `null` (impreso `-`) |
| declaracion_fumigacion | `NO` |
| estado | `ACTIVA` |

### Cupo / turno

| Campo | Valor esperado |
|---|---|
| codigo | `NM32009999` |
| fecha | `2026-11-28` |
| banda_horaria | `16:00 - 16:30` |
| planta_codigo | `20573` |
| localidad | `PÉREZ` |
| provincia | `SANTA FE` |
| cuit_transportista | `30712345678` |
| empresa_transportista | `TRANSPORTE LOS PRIMOS S.A.` |
| chofer | `PÉREZ, JUAN CARLOS` |
| dni_chofer | `30123456` |
| dominio_chasis | `AB123CD` |
| dominio_acoplado | `AC456DE` |
| producto | `SOJA` |
| campania | `2526` |
| numero_cpe | `00000-00009999` |
| ctg | `10987654321` |
| fecha_vencimiento_cpe | `2026-11-29` |
| estado | `ASIGNADO` |

## Campos que ya espera Wade

Wade tiene un motor de documentos de vehículo. Para licencia, seguro y cédula
ya usa estos campos (ver [`../reuso-wade.md`](../reuso-wade.md)):

| Licencia | Seguro | Cédula verde |
|---|---|---|
| numero_licencia | dominio | numero_cedula |
| nombre | polizas[] | dominio |
| apellido | compania | marca |
| direccion | asegurado | modelo |
| localidad | fecha_inicio | tipo |
| clase | fecha_vencimiento | uso |
| fecha_nacimiento | marca | chasis |
| fecha_otorgamiento | modelo | motor |
| fecha_vencimiento | motor | vencimiento |
| | chasis | sin_vencimiento |
| | | condicion |
| | | titular |
| | | documento_titular |

Para Sorgo hay que agregar `dni`, `cpe` y `numero_turno` al schema/prompt.
El detalle está en [`../reuso-wade.md`](../reuso-wade.md).

## Cómo probar el OCR

Casos mínimos que conviene cubrir:

1. **Imagen limpia** (las muestras de esta carpeta).
2. **Foto de celular** con brillo, sombra o perspectiva.
3. **Imagen rotada 90°**.
4. **Baja resolución** (simular conexión lenta).
5. **Documento parcialmente tapado** (probar confianza baja).
6. **Datos que no coinciden** (por ejemplo, DNI de una persona y licencia de
   otra) para probar las reglas de cruce.

El corpus con estas variantes ya generado, la matriz de casos y la planilla de
resultados están en [`pruebas-ocr/`](pruebas-ocr/README.md). Para medir
precisión campo por campo contra el ground truth:

```bash
cd back
bun run ocr:bench
```

Métricas sugeridas:

```text
precisión_campo = campos_correctos / campos_totales
tasa_extracción = documentos_con_al_menos_un_campo / documentos_totales
tasa_error_crítico = documentos_con_DNI/patente/CUIT_incorrecto / documentos_totales
```

Para el MVP, un campo crítico mal leído (DNI, patente, CUIT, vencimiento)
debe ir a revisión humana, no pasar como verde.

## Referencias oficiales

| Documento | Referencia |
|---|---|
| CPE — qué es, validez, QR, validaciones online | <https://www.afip.gob.ar/actividadesAgropecuarias/sector-agro/carta-porte-electronica/carta-porte-granos/que-es.asp> |
| CPE — sujetos obligados y SISA | <https://www.afip.gob.ar/actividadesAgropecuarias/sector-agro/carta-porte-electronica/carta-porte-granos/sujetos.asp> |
| CPE — intervinientes y ejemplos de CUITs | <https://www.afip.gob.ar/actividadesAgropecuarias/sector-agro/carta-porte-electronica/carta-porte-granos/intervinientes.asp> |
| CPE — casos prácticos y pantallas (PDF) | <https://www.afip.gov.ar/actividadesAgropecuarias/documentos/Presentacion-CPE-Casos%20practicos.pdf> |
| CPE — emisión y confirmación de arribo (PDF) | <https://www.afip.gov.ar/actividadesAgropecuarias/sector-agro/carta-porte-electronica/carta-porte-granos/ayuda/documentos/Emision-y-confirmacion-CPE.pdf> |
| DNI — características y medidas de seguridad | <https://www.argentina.gob.ar/interior/dni/caracteristicas-y-medidas-de-seguridad-de-tu-dni> |
| Licencia — nuevo modelo | <https://www.argentina.gob.ar/seguridadvial/licencianacional/nuevomodelo> |
| Licencia — clases y subclases | <https://www.argentina.gob.ar/seguridadvial/licencianacional/clasesysubclases> |
| Cédula digital del vehículo | <https://www.argentina.gob.ar/miargentina/servicios/cedulas-de-tu-vehiculo-digital> |
| Constancia de inscripción AFIP/ARCA | <https://www.afip.gov.ar/genericos/cinscripcion/archivocompleto.asp> |
| Formulario de Asignación de Cupo de Descarga (Res. 25/13) | <http://www.acopiadorescba.com/content/circulares-digitales/impuestos-provinciales/santa-fe/formulario-de-asignacion-de-cupos-de-descarga-resolucion-provincial-no-25-2013> |
| STOP / cupo en el CTG | <https://news.agrofy.com.ar/noticia/165686/ya-es-oficial-nuevo-sistema-turnos-descarga-puertos> |

## Cómo agregar una muestra

1. Usar datos inventados y coherentes con la tabla de ground truth.
2. Poner marca de agua “FICTICIO” y leyenda “NO VÁLIDO”.
3. Guardar en `muestras-ficticias/` con nombre en kebab-case.
4. Agregar la fila en la tabla y los campos esperados.
5. No subir documentos reales de personas ni de empresas.
