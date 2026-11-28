# Casos de prueba de OCR

> **Qué es:** un corpus de imágenes degradadas y una matriz de casos para
> probar el motor OCR de documentos de Sorgo sin usar datos reales.
>
> **Qué no es:** las imágenes no son documentos válidos, no acreditan identidad
> ni titularidad, y no sirven para validar autenticidad legal. Son fotos
> sintéticas con marca de agua “FICTICIO”.

Este corpus complementa las muestras limpias de
[`../muestras-ficticias/`](../muestras-ficticias/) y el ground truth de
[`../README.md#ground-truth-para-probar-ocr`](../README.md#ground-truth-para-probar-ocr).

## 1. Alcance

Entra en esta batería:

- Detección del tipo de documento (`dni`, `licencia`, `cedula_verde`,
  `seguro`, `vtv`, `cpe`, `cupo`).
- Extracción de campos y confianza por documento.
- Comportamiento con fotos de celular, rotación, baja resolución, blur y
  oclusión parcial.
- Detección de varios documentos en una misma página.
- Rechazo limpio de archivos que no son documentos y de PDF (Fase 1).
- Cálculo de `vencido` contra la fecha del viaje.

No entra acá:

- Reglas de cruce entre documentos (DNI contra licencia, patente contra CPE).
- Semáforo verde/amarillo/rojo y estados del legajo.
- Validación de QR, firma digital o autenticidad.
- Documentos de empresa (AFIP, ART, F931, CNRT).
- PDF multipágina: el lector lo rechaza explícitamente en esta fase.

Las reglas de negocio se prueban en `back/test/ocr.test.ts` y en la capa de
validación; esta batería mide **solo la lectura**.

## 2. Cómo se genera el corpus

Las variantes se generan con
[`generar-variantes.py`](generar-variantes.py) a partir de las muestras
limpias. El script es determinístico y no usa datos reales.

Requisitos: Python 3, Pillow y numpy.

```bash
python3 docs/ejemplos-documentos/pruebas-ocr/generar-variantes.py
```

| Carpeta | Qué simula | Documentos |
|---|---|---|
| `foto-celular/` | Perspectiva, inclinación, luz despareja, ruido y compresión JPEG | Los 7 |
| `rotada-90/` | Foto girada 90° | DNI y CPE |
| `baja-resolucion/` | Imagen de 600 px de ancho y JPEG de baja calidad | DNI y CPE |
| `borrosa/` | Desenfoque y compresión | Licencia, seguro y VTV |
| `tapada/` | Objeto opaco sobre el centro-derecha del documento | DNI y CPE |
| `mixto/` | DNI y licencia en la misma página | 1 página con 2 documentos |
| `no-documento/` | Foto que no contiene documentación | 1 imagen |
| `pdf/` | Legajo de 7 páginas en PDF | Los 7 |

## 3. Cómo ejecutar

Todos los comandos se corren desde `back/`. El modo real necesita una API key
en `back/.env` o en el `.env` de la raíz (`OPENAI_API_KEY` o
`DEEPSEEK_API_KEY`). Sin key, el motor cae en mock.

```bash
cd back

# Caso base: muestras limpias (el CLI las busca solo)
bun run ocr

# Variantes: pasar los archivos explícitamente
bun run ocr ../docs/ejemplos-documentos/pruebas-ocr/foto-celular/*.jpg
bun run ocr ../docs/ejemplos-documentos/pruebas-ocr/tapada/*.jpg
```

La salida tiene dos partes:

- `stderr`: resumen con proveedor, modelo, páginas, tiempo, tokens y cantidad
  de documentos.
- `stdout`: JSON del legajo, listo para guardar y comparar.

Para conservar el resultado de un caso:

```bash
bun run ocr ../docs/ejemplos-documentos/pruebas-ocr/foto-celular/*.jpg \
  > /tmp/ocr-foto-celular.json
```

### Modo mock

```bash
OCR_MODE=mock bun run ocr ../docs/ejemplos-documentos/pruebas-ocr/foto-celular/*.jpg
```

El mock **no lee la imagen**: infiere el tipo por el nombre del archivo y
devuelve un fixture. Sirve para probar el circuito, el CLI y el formato de
salida, no la calidad del OCR. Por eso:

- `mixto/dni-licencia.jpg` devuelve solo `licencia` (el nombre contiene
  “licencia”).
- `no-documento/foto-camion.jpg` devuelve el legajo completo de fixtures.
- Un archivo renombrado cambia el tipo detectado.

Los casos con contenido degradado, nombre engañoso y “no documento” **deben**
correrse en modo real.

## 4. Matriz de casos

| ID | Escenario | Archivos | Qué prueba | Resultado esperado |
|---|---|---|---|---|
| C01 | Legajo limpio | `../muestras-ficticias/*.png` | Línea base de extracción | 7/7 documentos, `no_detectados` vacío, campos críticos exactos |
| C02 | Foto de celular | `foto-celular/*.jpg` | Perspectiva, luz y compresión | 7/7 documentos, campos críticos exactos, sin valores inventados |
| C03 | Rotada 90° | `rotada-90/dni.jpg`, `rotada-90/cpe.jpg` | Orientación | Ambos detectados y con campos críticos correctos |
| C04 | Baja resolución | `baja-resolucion/dni.jpg`, `baja-resolucion/cpe.jpg` | Texto chico y artefactos JPEG | Tipos detectados; críticos exactos o declarados en `campos_ilegibles` |
| C05 | Borrosa | `borrosa/*.jpg` | Pérdida de nitidez | Tipos detectados; vencimientos y patentes exactos o marcados ilegibles |
| C06 | Tapada | `tapada/*.jpg` | Oclusión parcial | `campos_ilegibles` no vacío y confianza menor que en C01; los campos tapados quedan en `null` |
| C07 | Dos documentos en una página | `mixto/dni-licencia.jpg` | Multi-documento por página | `dni` y `licencia` con `pagina: 1` |
| C08 | No es un documento | `no-documento/foto-camion.jpg` | No inventar datos | Ningún documento válido (o solo `otro`), sin campos críticos inventados |
| C09 | PDF | `pdf/legajo-7-paginas.pdf` | Error controlado de Fase 1 | Falla con “PDF todavía no soportado…”, sin llamar a la API |
| C10 | Nombre engañoso | `dni.jpg` copiado como `cpe.jpg` | Contenido por encima del nombre | En modo real se detecta `dni`, no `cpe` |
| C11 | Vencimientos | `../muestras-ficticias/*.png` | Cálculo de `vencido` | Comparar cada `fecha_vencimiento` contra la fecha de ejecución |

### C01 — Legajo limpio

Es la referencia contra la que se comparan todos los demás casos. Con las 7
muestras limpias en una sola llamada:

- `documentos` tiene 7 entradas y `no_detectados` está vacío.
- Los valores coinciden con el
  [ground truth](../README.md#ground-truth-para-probar-ocr).
- `pagina` va de 1 a 7 en el orden en que se pasaron los archivos.
- La confianza de cada documento es alta (referencia: ≥ 0,90).

### C02 — Foto de celular

Se pasan las 7 fotos en una sola llamada para probar el caso realista de un
legajo fotografiado. El criterio duro es el mismo que C01 para los campos
críticos: si la patente, el DNI o el CUIT salen mal, el caso falla aunque la
confianza sea alta.

No se exige que los campos no críticos (por ejemplo, `planta_direccion`)
coincidan al carácter; sí que no se inventen.

### C03 — Rotada 90°

El prompt del motor ya contempla documentos rotados. Se espera que el modelo
lea ambas imágenes sin preprocesarlas. Si falla, la solución es rotar en el
cliente o agregar detección de orientación, no bajar el criterio.

### C04 — Baja resolución

Se baja el ancho a 600 px y se guarda con JPEG calidad 32. El objetivo es
distinguir dos situaciones:

- **Aceptable:** el tipo se detecta y los críticos salen bien.
- **Aceptable con revisión:** algún crítico no se puede leer, pero aparece en
  `campos_ilegibles` y queda en `null`.
- **Falla:** devuelve un valor incorrecto con confianza alta.

### C05 — Borrosa

Tres documentos con desenfoque moderado. Lo importante es que el motor no
complete números de póliza o fechas “parecidas”. Un vencimiento mal leído es
más peligroso que un campo vacío.

### C06 — Tapada

La imagen tiene un objeto opaco sobre el centro-derecha. Según el documento,
tapa zonas distintas (por ejemplo, en el DNI tapa el nombre; en la CPE, parte
de pesos y destino). Se evalúa:

- `campos_ilegibles` debe nombrar los campos afectados.
- El valor de esos campos debe ser `null`, no una invención.
- La confianza debe ser menor que la del mismo documento en C01.
- Los campos críticos que quedaron visibles deben seguir siendo correctos.

> La confianza del modelo no está calibrada. Para el MVP se usa el umbral
> 0,80 del plan de validación: por debajo, el documento va a revisión humana.

### C07 — Dos documentos en una página

`mixto/dni-licencia.jpg` tiene el DNI a la izquierda y la licencia a la
derecha. Se esperan dos documentos distintos, ambos con `pagina: 1`. Este caso
solo tiene sentido en modo real; el mock devuelve uno solo por el nombre.

### C08 — No es un documento

La foto muestra un paisaje con el texto “NO ES UN DOCUMENTO”. Se acepta que el
modelo devuelva `documentos: []`, un documento `otro`, o incluso un objeto
vacío, pero **no** que invente un DNI, una patente o un CUIT. En el resultado
normalizado, `no_detectados` debería listar los 7 tipos.

### C09 — PDF

En Fase 1 el lector rechaza PDF antes de llamar a la API:

```text
PDF todavía no soportado en esta fase: subí una imagen (JPG/PNG) o convertí el PDF a imagen
```

El comando debe salir con código 1 y ese mensaje, sin consumir tokens. Cuando
se implemente PDF, este caso pasa a esperar 7 documentos con `pagina` 1–7.

> C09 tiene que correrse en modo API. El mock no valida el MIME y devuelve el
> legajo de fixtures aunque el archivo sea PDF.

### C10 — Nombre engañoso

Copia el DNI con nombre de CPE:

```bash
cp ../docs/ejemplos-documentos/pruebas-ocr/foto-celular/dni.jpg /tmp/cpe.jpg
bun run ocr /tmp/cpe.jpg
```

En modo real, el tipo detectado debe ser `dni` porque el modelo lee el
contenido. En mock, el resultado será `cpe`: eso confirma la limitación del
mock, no un error del motor.

### C11 — Vencimientos

Con la fecha de ejecución, cada documento debe quedar marcado así:

```text
vencido = fecha_vencimiento < hoy
```

Para las muestras, ejecutando el 28/11/2026:

| Documento | Vencimiento | `vencido` |
|---|---|---|
| Licencia | 2027-12-31 | `false` |
| Seguro | 2026-12-31 | `false` |
| VTV | 2027-05-15 | `false` |
| CPE | 2026-11-29 | `false` |
| Cédula | sin vencimiento | `false` |
| Cupo | sin vencimiento propio | `null` |

Si se ejecuta después del 29/11/2026, la CPE debe pasar a `true`. Este caso es
sensible a la fecha: para un resultado estable, usar los tests con `today`
fijo de `back/test/ocr.test.ts`.

## 5. Campos críticos

Se consideran críticos los que habilitan o bloquean un viaje. Un error en
cualquiera de estos campos es **S1** y no puede terminar en verde:

| Documento | Campos críticos |
|---|---|
| DNI | `numero_dni`, `apellido`, `nombre`, `fecha_nacimiento` |
| Licencia | `numero_licencia`, `apellido`, `nombre`, `clase`, `fecha_vencimiento` |
| Cédula | `dominio`, `chasis`, `titular`, `documento_titular` |
| Seguro | `dominio`, `polizas`, `fecha_vencimiento` |
| VTV | `dominio`, `chasis`, `fecha_vencimiento`, `resultado` |
| CPE | `numero_cpe`, `ctg`, `cuit_transportista`, `cuit_chofer`, `dominio_chasis`, `dominio_acoplado`, `numero_turno`, `fecha_vencimiento`, `peso_neto_kg`, `campania` |
| Cupo | `codigo`, `fecha`, `banda_horaria`, `dominio_chasis`, `dominio_acoplado`, `numero_cpe`, `fecha_vencimiento_cpe` |

Además de los críticos, se evalúa la **no invención**: todo valor devuelto
tiene que estar visible en la imagen o ser `null`. Un dato inventado en un
campo no crítico también es un hallazgo, aunque no bloquee la demo.

## 6. Métricas

Se calculan por caso y por documento:

```text
precisión_campo   = campos_correctos / campos_evaluados
tasa_extracción   = documentos_con_al_menos_un_campo / documentos_esperados
tasa_error_crítico = documentos_con_un_crítico_incorrecto / documentos_esperados
tasa_invención    = valores_no_visibles / valores_devueltos
```

Objetivos para la demo:

- `tasa_error_crítico = 0` en C01, C02 y C03.
- `tasa_extracción = 1` en C01 y C02.
- `tasa_invención = 0` en todos los casos.
- En C04, C05 y C06 se acepta menor extracción, pero no un crítico incorrecto
  con confianza alta.

## 7. Planilla de resultados

[`resultados.csv`](resultados.csv) tiene el encabezado para registrar cada
corrida. Una fila por caso y documento:

```text
fecha,responsable,modelo,modo,case_id,archivo,tipo_esperado,tipo_detectado,confianza,criticos_ok,criticos_total,alucinaciones,resultado,observaciones
2026-11-28,Lautaro,gpt-5.4-mini,api,C06,tapada/dni.jpg,dni,dni,0.72,2,3,0,revisión,"nombre tapado; queda null"
```

Valores de `resultado`: `ok`, `revisión` o `falla`.

## 8. Corrida inicial (28/11/2026)

Corrida parcial en modo real con `gpt-5.4-mini`, una página por llamada
(~4–5k tokens por imagen). No reemplaza la matriz completa: es la línea base
para comparar cuando se toque el prompt o el preprocesado.

| Caso | Archivo | Resultado | Hallazgo |
|---|---|---|---|
| C02 | `foto-celular/dni.jpg` | parcial | Tipo correcto, confianza 0,98. `tramite_numero` salió `0057000600` (impreso `00570060060`) y `of_identificacion` volvió como el string `"null"` en vez de `0070`. No son críticos. |
| C02 | `foto-celular/cpe.jpg` | falla | `fecha_emision` y `fecha_vencimiento` se leyeron como 2025 en vez de 2026, con confianza 0,98. Es un error crítico. Además perdió “S.A.” y “· 20573” en destinatario/destino. |
| C03 | `rotada-90/cpe.jpg` | parcial | Críticos correctos. `destino` salió `SILGRAN ROSARIO - 20573` y `renspa` salió `12.345.678/0001`, un valor que no está impreso (la imagen dice `1234567890`). |
| C06 | `tapada/dni.jpg` | falla | Confianza 0,98 y `campos_ilegibles` vacío. `nacionalidad`, `ejemplar` y `fecha_emision` quedaron en `null` sin señalar la oclusión. No inventó, pero no dispara revisión. |
| C06 | `tapada/cpe.jpg` | falla | Confianza 0,98 y `campos_ilegibles` vacío. `campania` y `peso_neto_kg` (tapados) quedaron en `null` sin aviso; `renspa` también quedó `null`. |
| C07 | `mixto/dni-licencia.jpg` | ok | Dos documentos en `pagina: 1`, críticos correctos, confianza 0,99. Se repite el string `"null"` en `of_identificacion`. |

### Hallazgos accionables

1. **`"null"` como texto:** el modelo a veces devuelve el string `"null"` en
   lugar de JSON `null`. Conviene normalizarlo en el preprocesado de `text`
   (`schema.ts`) y tratarlo como campo vacío.
2. **`campos_ilegibles` no es confiable:** en las dos pruebas de oclusión vino
   vacío. No alcanza con la autoevaluación del modelo: si un campo crítico
   queda `null`, el documento debería ir a revisión igual.
3. **Fechas en CPE fotografiada:** el año se confundió (2026 → 2025) con
   confianza alta. Es el error más peligroso de la corrida. Vale la pena
   recortar/enderezar la zona superior o validar el año contra un rango
   plausible antes de aceptar el vencimiento.
4. **`renspa` inventado:** el motor completó un formato de RENSPA que no estaba
   impreso. Refuerza la regla de no inventar y la necesidad de comparar contra
   el texto visible, no solo contra el schema.
5. **Campos sin normalizar:** `tarifa` salió `50.000` en una corrida y `50000`
   en otra; `km_a_recorrer` y `tarifa` no pasan por normalización. Si se van a
   comparar, normalizarlos o documentar que son texto libre.
6. **Fixtures del mock:** alinearlos con el ground truth de las imágenes. Hoy
   un test del mock puede pasar con valores que la imagen no tiene.

## 9. Criterio de aprobación

Para dar la batería por aprobada:

1. C01, C02 y C03 pasan sin errores críticos.
2. C04, C05 y C06 no devuelven valores incorrectos: o aciertan, o marcan el
   campo como ilegible y lo dejan en `null`.
3. C07 detecta los dos documentos de la página.
4. C08 no inventa un documento válido.
5. C09 falla con el mensaje esperado y sin llamar a la API.
6. C10 detecta por contenido en modo real.
7. No hay valores inventados en ningún caso.

Si falla un crítico en C01 o C02, la demo no está lista. Si falla solo en
C04–C06, el flujo puede mostrarse con revisión manual, pero hay que decirlo.

## 10. Limitaciones conocidas

- **PDF no soportado:** el lector lo rechaza a propósito en Fase 1.
- **Mock basado en el nombre:** no lee la imagen. No usar para medir calidad.
- **Fixtures desalineados:** el mock y las imágenes no siempre coinciden. Las
  diferencias más relevantes:

  | Documento | Campo | Mock | Imagen |
  |---|---|---|---|
  | DNI | `fecha_emision` | 2025-01-01 | 2022-06-01 |
  | DNI | `fecha_vencimiento` | 2030-08-31 | 2032-06-01 |
  | Licencia | `fecha_otorgamiento` | 2025-01-01 | 2024-01-01 |
  | Cédula | `chasis` | 9BSR4500000000000 | 9BSR4X20001234567 |
  | Cédula | `motor` | DC13000000 | DC13-123456 |
  | Seguro | `fecha_vencimiento` | 2027-01-01 | 2026-12-31 |
  | Seguro | `compania` | LA SEGUNDA | ASEGURADORA DEMO S.A. |
  | CPE | `titular_carta_de_porte` | TRANSPORTE LOS PRIMOS S.A. | ACOPIO DEMO S.A. |
  | CPE | `remitente_comercial_productor` | CAMPO PÉREZ | PRODUCTOR DEMO |
  | CPE | `destino` | PÉREZ, SANTA FE | SILO GRAN ROSARIO · 20573 |
  | CPE | `km_a_recorrer` | 15 | 95 |
  | CPE | `tarifa` | 0 | 50.000 |

  Para medir precisión, usar siempre el ground truth de
  [`../README.md`](../README.md#ground-truth-para-probar-ocr). Alinear los
  fixtures con las imágenes queda como deuda técnica.
- **Fotos sintéticas:** cubren perspectiva, luz, blur y oclusión, pero no
  reemplazan una prueba con fotos reales de celular en la planta.
- **Confianza no calibrada:** el umbral 0,80 es una regla del MVP, no una
  probabilidad validada.

## 11. Mantenimiento

1. Si cambia una muestra limpia, actualizar el ground truth de
   [`../README.md`](../README.md) y volver a generar las variantes.
2. Si se agrega un documento, sumarlo a `SCENARIOS` en
   [`generar-variantes.py`](generar-variantes.py), regenerar y agregar la fila
   en la matriz.
3. No subir documentos reales: este corpus es solo ficticio.
4. Si se implementa PDF o detección de orientación, actualizar C09 y C03.
