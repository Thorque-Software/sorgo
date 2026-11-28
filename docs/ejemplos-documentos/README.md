# Ejemplos de documentos para OCR

Esta carpeta reúne:

1. **Muestras ficticias** generadas para probar el OCR sin usar datos
   personales.
2. **Referencias oficiales** para entender qué campos tiene cada documento.
3. **Un ejemplo real de CPE** aportado por el equipo, solo como referencia
   local.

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

Estos son los datos que debería devolver el OCR de las muestras. Se pueden
usar para medir precisión campo por campo.

| Campo | Valor ficticio |
|---|---|
| Apellido | PÉREZ |
| Nombre | JUAN CARLOS |
| DNI | 30.123.456 |
| Fecha de nacimiento | 12/03/1985 |
| Licencia | 30123456 |
| Clase | E1 |
| Vencimiento licencia | 31/12/2027 |
| Domicilio licencia | BV. OROÑO 1234 |
| Localidad licencia | ROSARIO, SANTA FE |
| N° cédula | AYP85863 |
| Dominio chasis | AB123CD |
| Dominio acoplado | AC456DE |
| Titular | TRANSPORTE LOS PRIMOS S.A. |
| CUIT transportista | 30-71234567-8 |
| CUIT chofer | 20-30123456-3 |
| Seguro | Póliza 123456789 / CERT-2026-001 |
| VTV | VTV-987654 / vence 15/05/2027 |
| CTG | 10987654321 |
| N° CPE | 00000-00009999 |
| N° Turno / cupo | NM32009999 |
| Banda horaria | 16:00–16:30 |
| Especie / campaña | SOJA / 2526 |
| Peso bruto / tara / neto | 45.000 / 15.000 / 30.000 kg |
| Origen | PÉREZ, SANTA FE |
| Destino / planta | PÉREZ, SANTA FE · 20573 |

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
