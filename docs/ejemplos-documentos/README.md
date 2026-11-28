# Ejemplos de documentos para OCR

Esta carpeta reúne dos cosas:

1. **Muestras ficticias** generadas para probar el OCR sin usar datos personales.
2. **Referencias oficiales** para entender qué campos tiene cada documento y
   qué se puede validar.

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

### DNI

![DNI ficticio](muestras-ficticias/dni.png)

**Campos esperados:** apellido, nombre, DNI, fecha de nacimiento, sexo,
ejemplar, fecha de emisión, nacionalidad, lugar de nacimiento.

**Validaciones:** formato de DNI (7–8 dígitos), nombre y apellido presentes,
coincidencia con licencia y CPE, foto legible.

### Licencia Nacional de Conducir

![Licencia ficticia](muestras-ficticias/licencia.png)

**Campos esperados:** apellido y nombre, DNI, número de licencia, clase,
válida hasta, restricciones, fecha de emisión, jurisdicción.

**Validaciones:** vigencia, clase compatible con el vehículo (C1/C2/C3 para
rígido, E1 para articulado), restricciones, coincidencia de nombre y DNI.

### Cédula del automotor

![Cédula ficticia](muestras-ficticias/cedula.png)

**Campos esperados:** dominio, marca, modelo, año, tipo, uso, chasis, motor,
titular, CUIT, fecha de emisión. En el caso de un articulado, también la
cédula del acoplado.

**Validaciones:** patente contra seguro, VTV y CPE; titular contra
transportista; chasis contra VTV; que el acoplado declarado sea el físico.

### Seguro automotor

![Seguro ficticio](muestras-ficticias/seguro.png)

**Campos esperados:** aseguradora, póliza, certificado, asegurado, CUIT,
vehículo/patente, cobertura, vigencia, cuota, medio de pago.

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

**Campos esperados:** número de CPE, fecha de emisión, estado, CUIT
solicitante, CUIT transportista, CUIT chofer, patentes, origen, destino,
planta, especie, cosecha, kilos, cupo/turno, fumigación, km, fecha/hora de
partida.

**Validaciones:** estado activo, vigencia, CUITs, patente, chofer, planta,
especie, cosecha, kilos, cupo, que no esté duplicada o usada.

## Ground truth para probar OCR

Estos son los datos que debería devolver el OCR de las muestras. Se pueden
usar para medir precisión campo por campo.

| Campo | Valor ficticio |
|---|---|
| Apellido | PÉREZ |
| Nombre | JUAN CARLOS |
| DNI | 30.123.456 |
| Fecha de nacimiento | 12/03/1985 |
| Licencia | 12345678 |
| Clase | E1 |
| Vencimiento licencia | 31/12/2027 |
| Dominio chasis | AB123CD |
| Dominio acoplado | AC456DE |
| Titular | TRANSPORTE LOS PRIMOS S.A. |
| CUIT transportista | 30-71234567-8 |
| CUIT chofer | 20-30123456-3 |
| Seguro | Póliza 123456789 / CERT-2026-001 |
| VTV | VTV-987654 / vence 15/05/2027 |
| CPE | 123456789012 |
| Especie / cosecha | SOJA / 2025/2026 |
| Kilos | 30.500 kg |
| Cupo | STOP-16:30-AB123CD |
| Origen | CAMPO PÉREZ, SANTA FE |
| Destino | SILO GRAN ROSARIO · 1132 |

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

No son muestras descargables, pero son la fuente para entender el documento
real y sus campos.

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

## Documentos que no están en esta carpeta

- **Constancia de CUIT / AFIP:** se puede generar desde el sitio de ARCA; no
  incluimos una muestra porque varía según el contribuyente.
- **ART / F931 / pago sindical:** son documentos de la empresa, no del viaje;
  para el MVP se pueden modelar como “legajo de empresa” y usar una imagen
  genérica.
- **Cédula del acoplado:** la muestra incluye el bloque “ACOPLADO” dentro de
  la cédula del chasis; en la realidad es un documento aparte.
- **Carta de porte en papel / remito:** solo para excepciones; no es el caso
  principal de granos.

## Cómo agregar una muestra

1. Usar datos inventados y coherentes con la tabla de ground truth.
2. Poner marca de agua “FICTICIO” y leyenda “NO VÁLIDO”.
3. Guardar en `muestras-ficticias/` con nombre en kebab-case.
4. Agregar la fila en la tabla y los campos esperados.
5. No subir documentos reales de personas ni de empresas.
