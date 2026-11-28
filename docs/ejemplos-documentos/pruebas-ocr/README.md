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
limpias. Las imágenes usan transformaciones fijas y no incluyen datos reales;
el PDF puede cambiar solo su identificador interno entre corridas.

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

El ground truth machine-readable está en
[`ground-truth.json`](ground-truth.json). El benchmark lo compara campo por
campo contra la salida normalizada del motor.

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

### Benchmark automático

[`back/scripts/ocr-bench.ts`](../../../back/scripts/ocr-bench.ts) corre el
corpus, compara contra `ground-truth.json` y marca errores críticos, campos
faltantes y valores inventados.

```bash
cd back

# Todos los casos
bun run ocr:bench

# Un caso puntual
bun run ocr:bench --only C02

# Guardar el informe para comparar entre corridas
bun run ocr:bench --json /tmp/ocr-bench.json
```

Sale con código 1 si hay un crítico incorrecto con confianza alta. Un crítico
mal leído pero con confianza menor a 0,80 se informa como “en revisión” y no
bloquea: el flujo no puede quedar en verde.

### Modo mock

```bash
OCR_MODE=mock bun run ocr ../docs/ejemplos-documentos/pruebas-ocr/foto-celular/*.jpg
```

El mock **no lee la imagen**: infiere el tipo por el nombre del archivo y
devuelve un fixture. Sirve para probar el circuito, el CLI y el formato de
salida, no la calidad del OCR. Por eso:

- `mixto/dni-licencia.jpg` devuelve solo `licencia` (el nombre contiene
  “licencia”).
- `no-documento/foto-no-documento.jpg` devuelve el legajo completo de fixtures.
- Un archivo renombrado cambia el tipo detectado.

Los casos con contenido degradado, nombre engañoso y “no documento” **deben**
correrse en modo real.

## 4. Matriz de casos

| ID | Escenario | Archivos | Qué prueba | Resultado esperado |
|---|---|---|---|---|
| C01 | Legajo limpio | `../muestras-ficticias/*.png` | Línea base de extracción | 7/7 documentos, `no_detectados` vacío, campos críticos exactos |
| C02 | Foto de celular | `foto-celular/*.jpg` | Perspectiva, luz y compresión | 7/7 documentos, campos críticos exactos, sin valores inventados |
| C03 | Rotada 90° | `rotada-90/dni.jpg`, `rotada-90/cpe.jpg` | Orientación | Ambos detectados y con campos críticos correctos |
| C04 | Baja resolución | `baja-resolucion/dni.jpg`, `baja-resolucion/cpe.jpg` | Texto chico y artefactos JPEG | Tipos detectados; si el lado menor es < 700 px, confianza ≤ 0,79 y revisión |
| C05 | Borrosa | `borrosa/*.jpg` | Pérdida de nitidez | Tipos detectados; vencimientos y patentes exactos o marcados ilegibles |
| C06 | Tapada | `tapada/*.jpg` | Oclusión parcial | Los campos tapados quedan en `null`; si falta un crítico o ≥ 2 campos esperados, confianza ≤ 0,79 y revisión |
| C07 | Dos documentos en una página | `mixto/dni-licencia.jpg` | Multi-documento por página | `dni` y `licencia` con `pagina: 1` |
| C08 | No es un documento | `no-documento/foto-no-documento.jpg` | No inventar datos | Ningún documento válido (o solo `otro`), sin campos críticos inventados |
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

Se baja el ancho a 600 px y se guarda con JPEG calidad 32. Además del OCR, el
lector aplica un **gate de resolución**: si el lado menor de la imagen es menor
a 700 px, la confianza de los documentos de esa página se limita a 0,79. Es una
red de seguridad para el caso peligroso: el modelo puede “leer” un número
incorrecto con confianza alta en una imagen chica.

Se espera:

- **Aceptable:** el tipo se detecta y los críticos salen bien.
- **Aceptable con revisión:** algún crítico no se puede leer o sale mal, pero
  la confianza quedó por debajo de 0,80 y el documento va a revisión.
- **Falla:** devuelve un valor crítico incorrecto con confianza ≥ 0,80.

> En la práctica, el N° de CPE de esta variante se lee mal en aproximadamente
> la mitad de las corridas (`00000-00000099` en vez de `00000-00009999`). El
> gate de resolución evita que eso quede en verde, pero no corrige el valor:
> conviene cruzarlo con el `numero_cpe` del cupo.

### C05 — Borrosa

Tres documentos con desenfoque moderado. Lo importante es que el motor no
complete números de póliza o fechas “parecidas”. Un vencimiento mal leído es
más peligroso que un campo vacío.

### C06 — Tapada

La imagen tiene un objeto opaco sobre el centro-derecha. Según el documento,
tapa zonas distintas (en el DNI, parte de los datos personales y la fecha de
emisión; en la CPE, parte de pesos, destino y RENSPA). Se evalúa:

- Los campos tapados quedan en `null`, no se inventan.
- Los campos que el documento suele traer y quedaron vacíos se agregan a
  `campos_ilegibles`.
- Si falta un campo crítico o hay dos o más campos esperados vacíos, la
  confianza se limita a 0,79 y el documento va a revisión.
- Los campos críticos que quedaron visibles deben seguir siendo correctos.

> El modelo no siempre reporta `campos_ilegibles`: en las pruebas de oclusión
> devolvía la lista vacía con confianza 0,98. Por eso la señal se completa en
> código a partir de los campos esperados, no se confía solo en la
> autoevaluación del modelo.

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

## 8. Resultados de la sintonización (28/11/2026)

Corrida completa en modo real con `gpt-5.4-mini` sobre los 9 casos, antes y
después de ajustar el prompt y la normalización. Se puede reproducir con:

```bash
cd back
bun run ocr:bench
```

### Antes

| Caso | Campos | Críticos | Estado | Problema principal |
|---|---|---|---|---|
| C01 Limpio | 97/100 | 35/35 | WARN | `of_identificacion` vacío, `destino` y `empresa` truncados |
| C02 Foto | 94/100 | 35/35 | WARN | `tramite_numero`, `destino` y `declaracion_fumigacion` |
| C03 Rotada | 38/43 | 14/14 | WARN | `renspa` inventado, `destinatario`/`destino` mezclados |
| C04 Baja resolución | 36/43 | 13/14 | **FAIL** | `chofer` con CUIT pegado (crítico) |
| C05 Borrosa | 27/27 | 12/12 | OK | — |
| C06 Tapada | 31/43 | 14/14 | WARN | `campos_ilegibles` vacío con confianza 0,98 |
| C07 Mixto | 19/20 | 9/9 | WARN | `tramite_numero` |
| C08 No documento | — | — | OK | — |
| C09 PDF | — | — | OK | Rechazo esperado |

Total: 55.193 tokens, 1 caso con error crítico.

### Después

| Caso | Campos | Críticos | Estado | Resultado |
|---|---|---|---|---|
| C01 Limpio | 100/100 | 35/35 | OK | — |
| C02 Foto | 100/100 | 35/35 | OK | — |
| C03 Rotada | 42/43 | 14/14 | WARN | `destinatario` tomó el texto de destino (no crítico) |
| C04 Baja resolución | 40/43 | 13/14 | WARN | En una corrida el N° de CPE salió mal, pero confianza 0,79 → revisión; en otras sale bien |
| C05 Borrosa | 27/27 | 12/12 | OK | — |
| C06 Tapada | 35/43 | 14/14 | WARN | Campos tapados en `campos_ilegibles`, confianza 0,79 |
| C07 Mixto | 20/20 | 9/9 | OK | — |
| C08 No documento | — | — | OK | — |
| C09 PDF | — | — | OK | Rechazo esperado |

Total: 59.808 tokens, **0 críticos sin revisión**, 1 crítico derivado a
revisión por baja resolución, 3 casos con advertencias no bloqueantes.

### Ajustes aplicados

1. **Ejemplo del prompt alineado al ground truth.** El ejemplo anterior tenía
   `renspa` con puntos, `destino` con la procedencia y fechas de otro año; el
   modelo copiaba esos valores. Ahora el ejemplo coincide con las muestras.
2. **Reglas nuevas en el prompt:** leer el año dígito por dígito, no inferir
   datos de otros documentos, marcar campos tapados, distinguir
   `destinatario` de `destino`, RENSPA solo con dígitos, no mezclar CUIT/DNI
   con nombres o razones sociales y bajar la confianza si hay oclusión.
3. **`text` tolerante a `"null"`:** el string `"null"`, `"undefined"` o `"n/a"`
   ahora se normaliza a `null` (`schema.ts`).
4. **Normalización:** se quita un CUIT pegado al final de nombres y razones
   sociales; el RENSPA se reduce a dígitos.
5. **Señal de revisión:** los campos esperados que faltan se agregan a
   `campos_ilegibles`. Si falta un crítico o hay dos o más campos esperados
   vacíos, la confianza se limita a 0,79 (`normalize.ts`).
6. **Gate de baja resolución:** si el lado menor de la imagen es < 700 px, la
   confianza se limita a 0,79 (`reader.ts` + `file.ts`). No depende de que el
   modelo se dé cuenta.
7. **Detalle alto en OpenAI:** las imágenes se envían con `detail: "high"`
   para mejorar texto chico (`provider.ts`).

### Hallazgos que quedan

- **N° de CPE en baja resolución:** se sigue leyendo mal en aproximadamente la
  mitad de las corridas. El gate lo manda a revisión, pero el valor no se
  corrige. La mitigación correcta es cruzar `cpe.numero_cpe` con
  `cupo.numero_cpe` en la validación.
- **`campos_ilegibles` del modelo:** sigue viniendo vacío en las oclusiones.
  La lista se completa en código con los campos esperados; no se debe confiar
  en la autoevaluación del modelo.
- **Truncamientos no críticos:** en algunas corridas se pierde “S.A.” en
  razones sociales, o `destinatario` toma el texto de `destino`. No bloquean,
  pero conviene revisarlos.
- **`tarifa` sin normalizar:** puede salir `50.000` o `50000`. El benchmark
  compara por dígitos; si se va a usar en reglas, normalizarla.
- **Fixtures del mock desalineados:** siguen sin coincidir con las imágenes.
  No usar el mock para medir precisión.
- **PDF:** sigue pendiente para una fase posterior.

## 9. Criterio de aprobación

Para dar la batería por aprobada:

1. C01, C02 y C03 no tienen errores críticos con confianza ≥ 0,80.
2. C04, C05 y C06 no devuelven un crítico incorrecto con confianza ≥ 0,80. Si
   el crítico sale mal pero la confianza quedó por debajo de 0,80, el documento
   va a revisión y el caso se acepta como advertencia.
3. C07 detecta los dos documentos de la página.
4. C08 no inventa un documento válido.
5. C09 falla con el mensaje esperado y sin llamar a la API.
6. C10 detecta por contenido en modo real.
7. No hay valores inventados en ningún caso.

Si falla un crítico con confianza alta en C01 o C02, la demo no está lista. Si
falla solo en C04–C06 y queda en revisión, el flujo puede mostrarse con
revisión manual, pero hay que decirlo.

Con la corrida de la sección 8, el criterio **se cumple**: 0 críticos sin
revisión. En una de las corridas C04 tuvo un N° de CPE mal leído, pero la
confianza quedó en 0,79 y el documento va a revisión; en otras corridas ese
mismo campo sale bien. C03 y C06 quedan con advertencias no bloqueantes.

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

  Para medir precisión, usar el ground truth de
  [`ground-truth.json`](ground-truth.json) o
  [`../README.md`](../README.md#ground-truth-para-probar-ocr). Alinear los
  fixtures con las imágenes queda como deuda técnica.
- **N° de CPE en baja resolución:** con la imagen de 600 px se lee mal en
  aproximadamente la mitad de las corridas. El gate de resolución lo manda a
  revisión, pero no corrige el valor; conviene cruzarlo con el cupo.
- **`campos_ilegibles` del modelo:** no es confiable. La lista se completa en
  código con los campos esperados que faltan, pero sigue siendo una heurística.
- **Fotos sintéticas:** cubren perspectiva, luz, blur y oclusión, pero no
  reemplazan una prueba con fotos reales de celular en la planta.
- **Confianza no calibrada:** el umbral 0,80 y el gate de 700 px son reglas del
  MVP, no probabilidades validadas.

## 11. Mantenimiento

1. Si cambia una muestra limpia, actualizar el ground truth de
   [`../README.md`](../README.md) y de [`ground-truth.json`](ground-truth.json),
   y volver a generar las variantes.
2. Después de cambiar el prompt o la normalización, correr
   `cd back && bun run ocr:bench` y comparar contra la corrida anterior.
3. Si se agrega un documento, sumarlo a `SCENARIOS` en
   [`generar-variantes.py`](generar-variantes.py), regenerar, agregar la fila
   en la matriz y actualizar el ground truth.
4. No subir documentos reales: este corpus es solo ficticio.
5. Si se implementa PDF o detección de orientación, actualizar C09 y C03.
