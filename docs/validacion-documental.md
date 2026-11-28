# Validación documental en el ingreso al silo

Análisis para automatizar al verificador manual. Qué documentos se usan, qué se
chequea, dónde falla y por qué el ingreso tarda lo que tarda.

> **Fecha:** 28/11/2026. **Contexto:** hackathon Aleph Rosario, track Logística.
> **Alcance:** ingreso de un camión con grano a un silo/acopio de la provincia
> de Santa Fe. No incluye exportación, aduana ni puerto, salvo que se aclare.
> **Aviso:** esto es un análisis operativo, no asesoramiento legal. Los
> requisitos pueden variar por planta, provincia y tipo de operación.

## 0. Resumen ejecutivo

1. **El verificador no valida “un documento”: valida un expediente.** En el
   caso típico mira DNI, licencia, cédula del chasis y del acoplado, seguro,
   VTV/RTO, Carta de Porte Electrónica (CPE) y el turno/cupo. A veces suma
   constancia de AFIP, ART, pago sindical y curso CNRT.
2. **El costo no es solo leer.** Es buscar el papel, entender qué falta,
   cruzar datos entre documentos, tipear todo en el sistema de la planta,
   resolver la excepción y volver a empezar con el camión siguiente.
3. **Un dato mal cargado no se corrige con una birome.** La CPE es
   electrónica: si la patente, el chofer, el CUIT, la planta o el cupo no
   coinciden, la operación se frena hasta que alguien corrija o reemita.
4. **El cuello de botella es la combinación de verificación secuencial +
   datos fragmentados + reproceso.** Una puerta con un solo verificador y
   10 minutos por camión atiende 6 camiones por hora. Con 100 camiones en 12
   horas hacen falta 8,3 por hora: la cola crece aunque “todo esté bien”.
5. **La regulación ya reconoce el problema.** La Resolución APSV 47/26 de
   Santa Fe habla de “legajos digitales” para “optimizar los tiempos de
   verificación documental en los ingresos” y mitigar cuellos de botella. No
   estamos inventando el dolor: está en la norma.
6. **La oportunidad de Sorgo:** prevalidar el expediente antes de que el
   camión llegue, cruzar los datos automáticamente y dejar en la puerta un
   semáforo verde/amarillo/rojo. El humano queda para la excepción, no para
   el 80% repetitivo.

## 1. Supuestos y límites

- El silo recibe grano de terceros (productor, acopio, corredor o
  transportista) y descarga en planta.
- El camión puede ser rígido (chasis con caja/batea) o articulado (tracto +
  acoplado/semirremolque). Eso cambia la licencia y los documentos del
  vehículo.
- La operación es dentro de Argentina y, para el caso de Santa Fe, con turno
  obligatorio del sistema STOP.
- No asumimos acceso a APIs oficiales de RENAPER, ANSV, AFIP o ARCA. El
  análisis distingue lo que se puede validar con el documento de lo que
  requiere integración o revisión humana.
- Los tiempos son **rangos de trabajo** construidos a partir del proceso
  documentado y de la experiencia del sector. No hay un benchmark público
  desagregado de “minutos de verificación documental por camión en un silo”;
  por eso incluimos un plan de medición en la sección 8.

## 2. El proceso real: de la tranquera a la descarga

El Manual de Buenas Prácticas de la SRT para transportistas de cereales en
terminales portuarias describe el circuito estándar. En un acopio cambian los
nombres y algunos controles, pero la lógica es la misma: el camión avanza por
etapas separadas y cada etapa vuelve a pedir datos.

| # | Etapa | Qué pasa | Documentos / datos | Quién interviene | Trabajo típico | Espera típica |
|---|---|---|---|---|---|---|
| 1 | Arribo y cola | El camión llega, espera en la playa o en la ruta. Se controla que tenga turno/cupo. | Turno/cupo, patente, CPE | Chofer, garita, APSV | 1–3 min | 10 min–2 h |
| 2 | **Ingreso / portería** | Se reciben los documentos, se controla identidad, vehículo y carga; se tipean los datos en el sistema de la planta; se genera una identificación interna. | DNI, licencia, cédula, seguro, VTV, CPE, cupo | Chofer, verificador, sistema de planta | **8–20 min** | 5–30 min |
| 3 | Pre-calado / desenlonado | El camión espera para que le saquen la lona y se prepare la muestra. | Identificación interna | Chofer, operario | 5–10 min | 10–40 min |
| 4 | Calada / muestreo | Se toma la muestra del grano. | Identificación interna, CPE | Calador | 5–15 min | 5–30 min |
| 5 | Laboratorio / calidad | Se analiza humedad, impurezas, daño, etc. | Muestra, sistema de laboratorio | Laboratorio | 10–30 min | 10–40 min |
| 6 | Balanza bruto | Se pesa el camión cargado. | Identificación interna, ticket de balanza | Balancero | 3–8 min | 5–30 min |
| 7 | Pre-descarga | El camión espera la plataforma o el turno de descarga. | Ticket de balanza | Chofer, operario | 1–3 min | 10–60 min |
| 8 | Descarga | Se descarga en plataforma, fosa o tolva. | Ticket de balanza | Operarios | 10–30 min | 5–30 min |
| 9 | Balanza tara | Se pesa el camión vacío; se calcula el neto. | Ticket de balanza, CPE | Balancero | 3–8 min | 5–20 min |
| 10 | Egreso | Se entrega la carta de porte “transportista” y se libera la salida. | CPE, ticket de balanza, identificación interna | Chofer, garita | 2–5 min | 5–20 min |

**El “Ingreso” es la etapa que nos interesa.** Es la única donde se juntan
todos los documentos, se controla la identidad y se decide si el camión pasa
o no. Todo lo que falla ahí bloquea las 8 etapas siguientes.

```text
Turno/cupo → Garita → Pre-calado → Calada → Lab → Balanza bruto
           → Descarga → Balanza tara → Egreso
```

La garita es un **cuello de botella secuencial**: si el camión no pasa la
garita, no accede a ninguna de las etapas siguientes.

### 2.1 Lo que hace el verificador, paso a paso

1. **Recibe el turno/cupo** y controla que sea para ese día, esa banda
   horaria, esa planta y esa patente.
2. **Pide la CPE** (o remito, en los casos exceptuados) y controla que esté
   activa, vigente y que los datos coincidan con el camión que tiene adelante.
3. **Pide el DNI** y la **licencia** del chofer. Controla nombre, número,
   categoría, vencimiento y que la licencia habilite el tipo de unidad.
4. **Pide la cédula** del chasis y del acoplado (verde o azul). Controla
   dominio/patente, titular y que el vehículo físico coincida.
5. **Pide el seguro** y el comprobante de pago. Controla patente, vigencia y
   cobertura.
6. **Pide la VTV/RTO** del chasis y del acoplado. Controla patente,
   vencimiento y resultado.
7. **Controla la carga**: especie, campaña, kilos, origen, destino, si está
   fumigada y si el cupo coincide con la CPE.
8. **Tipea todo en el sistema de la planta** y genera una identificación
   interna del transporte. En muchos casos vuelve a tipear lo que ya estaba
   en la CPE.
9. **Deriva** al camión a pre-calado, balanza o playa.
10. Si algo no cierra, **abre una excepción**: llama al transportista, al
    productor, al acopio o a su supervisor; pide fotos por WhatsApp; espera
    una corrección; o rechaza el ingreso.

> El Manual de la SRT lo dice explícitamente: en el ingreso “el Funcionario
> ingresará los datos del transporte y la carga en el sistema del Complejo” y
> el transportista entrega “Carta Porte o Remito según corresponda”. Es una
> carga manual de datos, no una lectura automática.

### 2.2 Dónde se cruza cada dato

| Dato | DNI | Licencia | Cédula | Seguro | VTV | CPE | Turno |
|---|---|---|---|---|---|---|---|
| Nombre del chofer | X | X |  |  |  |  |  |
| DNI del chofer | X | X |  |  |  |  |  |
| CUIT del chofer |  |  |  |  |  | X |  |
| Patente chasis |  |  | X | X | X | X | X |
| Patente acoplado |  |  | X | X | X | X | X |
| CUIT transportista |  |  |  |  |  | X |  |
| Destino / planta |  |  |  |  |  | X | X |
| Especie / campaña |  |  |  |  |  | X |  |
| Kilos |  |  |  |  |  | X |  |
| Fecha / vigencia |  | X |  | X | X | X | X |
| Cupo / banda |  |  |  |  |  | X | X |

Cada “X” es un cruce que el verificador hace a mano. Un error en cualquiera
de esas celdas puede frenar el ingreso.

## 3. Inventario de documentación

No existe una lista única: cada planta agrega requisitos. Esta es la unión de
lo que aparece en la normativa, en manuales del sector y en requisitos
públicos de plantas de la región.

### 3.1 Documentos del chofer

| Documento | Qué prueba | Campos típicos | Qué se controla | Falla típica |
|---|---|---|---|---|
| **DNI** | Identidad | Foto, nombre, apellido, número, sexo, ejemplar, fecha de nacimiento, fecha de emisión, fecha de vencimiento, trámite N° | Que la persona sea quien dice ser y que el nombre coincida con licencia y CPE | DNI ilegible, ejemplar viejo, foto que no coincide |
| **Licencia Nacional de Conducir** | Habilitación para conducir | Número, categoría/subclase, vencimiento, restricciones, foto | Vigencia, categoría compatible con el vehículo, que no tenga restricciones incompatibles | Categoría C cuando el camión es articulado (necesita E1), licencia vencida, licencia de otra jurisdicción sin certificado |
| **Constancia de CUIT** (a veces) | Situación fiscal del chofer/monotributo | CUIT, nombre, condición | Que el CUIT exista y esté activo | CUIT mal tipeado, constancia vieja, situación irregular |

**Categorías que importan** (ANSV):

- **C1, C2, C3:** camiones sin acoplado, según peso (hasta 12 t, hasta 24 t,
  más de 24 t).
- **E1:** vehículos de clase C o D con uno o más remolques o articulaciones.
  Es la que corresponde a un tracto con acoplado/semirremolque.
- **B2:** hasta 3.500 kg con acoplado de hasta 750 kg; no sirve para un
  camión de grano.

Un error frecuente es pedir “licencia clase E” genéricamente o aceptar una C
para un articulado. La validación tiene que comparar **tipo de unidad** con
**subclase**.

### 3.2 Documentos del vehículo

| Documento | Qué prueba | Campos típicos | Qué se controla | Falla típica |
|---|---|---|---|---|
| **Cédula verde o azul** (chasis y acoplado) | Titularidad y habilitación del vehículo | Dominio/patente, marca, modelo, año, chasis, motor, titular, uso | Que la patente física coincida, que el titular sea el transportista o esté autorizado, que el acoplado sea el declarado | Patente cambiada, acoplado distinto, cédula ilegible o de otro vehículo, falta la del acoplado |
| **Seguro obligatorio** | Cobertura de responsabilidad civil | Póliza, asegurado, patente, cobertura, vigencia, cuota al día | Vigencia, patente, cobertura, comprobante de pago | Póliza vencida, cuota impaga, patente que no coincide, seguro solo del chasis y no del acoplado |
| **VTV / RTO** | Aptitud técnica | Patente, chasis, fecha de inspección, vencimiento, resultado | Vigencia, patente, chasis y acoplado | VTV vencida, falta la del acoplado, oblea o certificado ilegible |
| **Patente legible** | Identificación física | Dominio | Que coincida con cédula, seguro, VTV y CPE | Patente sucia, tapada, doblada o con una letra cambiada |

La cédula digital en Mi Argentina tiene la misma validez que la física según
la normativa, pero muchas plantas siguen pidiendo la física o una impresión.
Eso es una fuente de fricción: el chofer muestra el celular, la garita no
tiene cómo escanearlo o no lo acepta.

### 3.3 Documentos de la carga

| Documento | Qué prueba | Campos típicos | Qué se controla | Falla típica |
|---|---|---|---|---|
| **Carta de Porte Electrónica (CPE)** | Respaldo legal y trazabilidad del traslado de granos | CTG, N° CPE, fecha de emisión y vencimiento, CUITs de intervinientes (titular, remitente, destinatario, transportista, chofer, pagador), origen, destino, N° de planta, especie, tipo, campaña, pesos bruto/tara/neto, patentes chasis/acoplado, partida, km, tarifa, N° de turno, fechas de arribo/descarga, fumigación, contingencias, QR y código de barras | Estado activo, vigencia, datos coincidentes, N° de turno, que no esté usada, que el destino sea la planta | Patente/chofer/CUIT/planta/especie/campaña/kilos mal cargados; CPE vencida; contingencia; N° de turno que no coincide; CPE duplicada |
| **Cupo / turno STOP** | Autorización de ingreso y permanencia | N° Turno (en la CPE), código alfanumérico, fecha, banda horaria, planta, patente | Que exista, que sea para esa planta y banda, que la patente coincida, que no esté usado | Camión sin turno, turno de otra planta, fuera de banda, patente distinta |
| **Remito / factura** (excepciones) | Respaldo comercial cuando no aplica CPE | Número, remitente, destinatario, producto, cantidad | Coincidencia con la carga | Remito incompleto, sin firma, no coincide con lo declarado |
| **CPE Derivados Granarios** | Subproductos y derivados | Similar a CPE | Especie, destino, patente, chofer | Se usa la CPE de grano cuando corresponde derivados, o al revés |
| **Certificado de fumigación** (si aplica) | Tratamiento de la mercadería | Producto, dosis, fecha, responsable | Que esté declarado y vigente | Fumigación no declarada o vencida |

La CPE es el documento central. Es obligatoria para granos no destinados a
siembra y legumbres secas; tiene una validez **máxima** de 5 días para
automotor y se puede prorrogar declarando “Contingencias”. El comprobante
tiene código de barras y QR; el QR permite ver origen y destino. El sistema
valida online domicilios de origen y planta de destino declarados en SISA, y
disponibilidad de stock del productor/operador.

En Santa Fe el cupo puede venir como `N° Turno` dentro de la CPE o como
Formulario de Asignación de Cupo de Descarga (Res. 25/13). Son dos soportes
del mismo control: el código alfanumérico, la planta, la fecha/banda y la
patente.

**No hay que hardcodear “5 días”.** La vigencia se calcula según los km y el
tipo de transporte. Un viaje de 490 km puede vencer ~36 horas después de la
emisión (por ejemplo, de 11:25 a 23:25 del día siguiente), no 5 días. La
norma fija el máximo; el sistema calcula el resto. El layout real tiene
`CTG`, `N° CPE` (formato `00000-00009999`) y `N° Turno` (por ejemplo
`NM32009999`) en la sección G.

### 3.4 Documentos de la empresa (legajo del transportista)

Muchas plantas no los piden por viaje, sino que los aprueban una vez y los
controlan por vencimiento. Eso es clave para automatizar: no es un documento
del chofer, es un **legajo de la empresa**.

| Documento | Qué prueba | Quién lo pide | Falla típica |
|---|---|---|---|
| **Constancia de inscripción AFIP** | Situación fiscal del transportista | Plantas, dadores de carga | Vencida, CUIT irregular, constancia de otra empresa |
| **ART / seguro de accidentes personales** | Cobertura del personal | Plantas (Yara, Palmar, otras) | Póliza vencida, empleado no listado, monto insuficiente |
| **F931 / aportes previsionales** | Relación laboral y aportes | Plantas | Mes anterior impago, formulario incompleto |
| **Pago sindical / libre deuda** | Cumplimiento gremial | Algunas plantas | Deuda, comprobante ilegible |
| **Curso CNRT / credencial** | Habilitación para cargas generales interjurisdiccionales | Algunas plantas | Curso vencido, no corresponde al tipo de carga |
| **Cláusula de no repetición / seguro de RC** | Cobertura frente a la planta | Algunas plantas | Falta, monto insuficiente |

Ejemplos públicos: Yara San Nicolás pide carnet de conducir, carnet de cargas
generales CNRT, cédulas verde/azul, VTV de chasis y acoplado, seguro de chasis
y acoplado con pago vigente, ART o seguro de accidentes y libre deuda
sindical/monotributo. Palmar pide, además, constancia de AFIP, F931, ART,
nómina de personal, cláusula de no repetición y pago sindical. No es lo mismo
que pida un silo chico que una terminal grande.

### 3.5 Lo que ya no corresponde pedir

- **RUTA:** el Registro Único del Transporte Automotor fue eliminado en 2024
  para el transporte de cargas. Si una planta lo sigue pidiendo, está
  aplicando un requisito viejo.
- **LINTI:** fue reemplazada por la licencia profesional interjurisdiccional
  (ANSV Disposición 54/2025). No es un documento vigente para pedir.
- **Carta de porte en papel para granos:** desde 2021 la CPE es el único
  documento válido para el traslado de granos no destinados a siembra. Puede
  haber excepciones (flete corto, operaciones específicas), pero no es la
  regla.

Esto importa porque parte del tiempo de la garita se va en discutir
requisitos que ya cambiaron.

### 3.6 Ejemplos de documentos

En [`ejemplos-documentos/`](ejemplos-documentos/README.md) dejamos:

- **Muestras ficticias** de DNI, licencia, cédula, seguro, VTV, CPE y
  cupo/turno, con datos inventados y marca de agua “FICTICIO”.
- **Ground truth** de cada muestra para medir precisión de OCR campo por
  campo.
- **Referencias oficiales** para entender el documento real y sus campos.
- **Casos de prueba** (foto de celular, rotada, baja resolución, datos que no
  coinciden).

Las muestras no son documentos válidos: sirven para desarrollar y demostrar,
no para reemplazar un documento real.

### 3.7 Reuso del motor de documentos de Wade

Wade ya tiene un motor de lectura de documentos de vehículo (licencia, seguro
y cédula verde) con prompt, schema Zod, normalización, cola y cálculo de
vencimientos. En Sorgo conviene reutilizarlo y extenderlo con DNI, CPE y
N° de turno. El detalle de archivos, campos y mapeo está en
[reuso-wade.md](reuso-wade.md); el plan de ejecución por fases está en
[plan-validacion.md](plan-validacion.md).

Resumen:

- **Ya resuelto:** licencia, seguro, cédula verde; fechas, dominio,
  confianza, campos ilegibles, vencido, `no_detectados`; frente/dorso de
  cédula fusionados.
- **A extender:** `dni`, `cpe`, `cupo` (o `numero_turno` dentro de CPE).
- **A agregar en Sorgo:** reglas de cruce entre documentos y contra el viaje.
- **Ejemplos reales:** `/home/teti/Archivos/Thorque/wade/licenciasData/`
  (solo prueba local, no commitear).
- **Ejemplo real de CPE:** archivo local que subió el equipo en
  `ejemplos-documentos/`; no publicar porque tiene datos reales.

## 4. Qué se valida, en concreto

### 4.1 Identidad

- Nombre y apellido del DNI = nombre y apellido de la licencia.
- DNI del DNI = DNI de la licencia.
- Si el DNI tiene fecha de vencimiento, controlarla.
- CUIT del chofer en la CPE = CUIT declarado por el transportista.
- Foto del DNI = persona en la cabina (validación visual; biometría es otro
  nivel).
- Que el chofer no sea distinto al declarado en la CPE.

### 4.2 Habilitación para conducir

- Licencia vigente a la fecha del viaje.
- Subclase compatible:
  - rígido: C1/C2/C3 según peso;
  - articulado: E1.
- Sin restricciones incompatibles (por ejemplo, lentes, adaptaciones,
  horario).
- Si es interjurisdiccional: licencia profesional habilitada y, si la planta
  lo pide, curso CNRT.

### 4.3 Vehículo

- Patente del chasis y del acoplado en cédula = patente física = seguro =
  VTV = CPE = turno.
- Titular de la cédula = transportista o autorizado.
- Cédula vigente (o digital válida).
- Seguro vigente y con pago al día.
- VTV/RTO vigente para chasis y acoplado.
- Que el acoplado físico sea el declarado (no se cambió a último momento).

### 4.4 Carga y CPE

- CPE existente, activa y vigente.
- Estado que habilita el traslado (no “con contingencia”, no “rechazada”,
  no “anulada”).
- `CTG` y `N° CPE` presentes y legibles.
- CUIT del titular, remitente, transportista, chofer, destinatario y pagador
  del flete; código de planta.
- Origen y destino declarados (localidad, provincia, RENSPA si es campo).
- Especie, tipo y campaña (por ejemplo `2526`, no `2025/2026`).
- Pesos: bruto, tara y neto; contraste con la balanza.
- Km a recorrer, fecha/hora de partida y tarifa.
- Fumigación declarada si corresponde.
- `N° Turno` (cupo) incluido en la CPE, si la planta lo exige.
- Fechas de arribo y descarga (pueden estar vacías antes de llegar).
- Que no esté duplicada o ya usada.
- Que la CPE corresponda al viaje que está físicamente en la puerta.

### 4.5 Turno / cupo

- Código alfanumérico válido (`N° Turno`, por ejemplo `NM32009999`).
- Fecha y banda horaria.
- Planta de destino.
- Patente.
- Que no esté usado.
- Que el camión no llegue más de 2 horas antes del inicio de la banda (en
  Santa Fe, para el anillo de control de 30 km).
- Que la planta haya cargado la programación diaria en STOP.

El cupo no siempre es un documento aparte: en la CPE real aparece como
`N° Turno` en la sección G. Si la planta usa otro sistema, se modela como
atributo del viaje o como documento `cupo` separado.

### 4.6 Empresa

- Constancia de AFIP vigente.
- ART vigente y con el chofer incluido.
- F931 del mes anterior, si la planta lo pide.
- Pago sindical / libre deuda, si la planta lo pide.
- Curso CNRT, si corresponde.
- Seguro de RC / cláusula de no repetición, si la planta lo pide.

### 4.7 La matriz de cruces que hace el verificador

```text
DNI ───── nombre ───── licencia ───── CPE (chofer)
  │                         │
  └──── DNI ────────────────┘

Cédula chasis ── patente ── seguro ── VTV ── CPE ── turno
Cédula acoplado ─ patente ── seguro ── VTV ── CPE ── turno

CUIT transportista ── constancia AFIP ── CPE
CUIT chofer ───────── CPE
CUIT destinatario ─── CPE ── planta destino
Especie/campaña ───── CPE ── carga física
Kilos ─────────────── CPE ── balanza
```

Cada línea es un control. Si una línea falla, el expediente no está completo.

## 5. Cuándo falla: taxonomía de errores

No todos los errores cuestan lo mismo. Algunos se resuelven en la garita en
5 minutos; otros obligan a reemitir la CPE y pueden costar un día.

| Tipo | Ejemplos | Dónde se detecta | Tiempo de resolución | Frecuencia esperada | ¿Se puede automatizar? |
|---|---|---|---|---|---|
| **Dato CPE no coincide** | Patente, chofer, CUIT, planta, especie, campaña, kilos, cupo | Garita o sistema de planta | 15 min–24 h (corregir/reemitir) | Alta | Sí, cruce automático y alerta temprana |
| **CPE vencida / contingencia** | Pasaron los 5 días, contingencia declarada, estado que no habilita | Garita / ARCA | 30 min–24 h | Media | Sí, alerta de vencimiento y estado |
| **Documento vencido** | Licencia, VTV, seguro, ART, CNRT | Garita | 1 h–días | Media | Sí, alerta; la renovación es humana |
| **Documento faltante** | Falta cédula del acoplado, seguro, constancia de AFIP | Garita | 30 min–24 h | Alta | Sí, checklist y legajo digital |
| **Documento ilegible** | Foto borrosa, copia, celular con brillo, papel roto | Garita | 5–30 min | Alta | Sí, OCR + control de calidad de imagen |
| **Identidad distinta** | Chofer reasignado, DNI de otra persona, nombre que no coincide | Garita | 15–60 min | Media | Parcial: cruce de datos; biometría es opcional |
| **Vehículo distinto** | Acoplado cambiado, patente de otro camión, chasis que no coincide | Garita | 30 min–24 h | Media | Sí, cruce patente/cédula/CPE |
| **Destino/planta equivocada** | CPE a otra planta, otra empresa del mismo puerto | Garita | 1–24 h | Media | Sí, cruce CUIT/planta |
| **Cupo no coincide** | Sin turno, turno de otra banda, patente distinta, turno usado | Garita / STOP | 15 min–24 h | Alta | Sí, validación con STOP/QR |
| **Legajo de empresa incompleto** | Falta ART, F931, pago sindical, curso CNRT | Garita / administración | 1 h–días | Media | Sí, legajo por empresa con vencimientos |
| **Sistema caído / sin señal** | ARCA, SISA, STOP, ERP, balanza, internet | Garita | 10–60 min | Media | Parcial: cache, modo offline, comprobante |
| **Error humano de tipeo** | O vs 0, I vs 1, letra cambiada, CUIT mal copiado | Garita / sistema | 10–60 min | Alta | Sí, OCR y validación de formato |
| **Fraude / documentación apócrifa** | Documento alterado, identidad falsa, CPE manipulada | Garita / auditoría | Legal | Baja | No se resuelve solo con OCR; requiere control legal |

### 5.1 Los errores que más frenan un camión

La literatura del sector coincide en los mismos puntos:

1. **Patente que no coincide.** Una letra o un número cambiado en el chasis o
   en el acoplado, o un acoplado distinto porque se cambió a último momento.
2. **Chofer distinto.** El transportista reasigna el viaje y no actualiza la
   CPE. El CUIT del chofer no es el del que maneja.
3. **Especie o campaña mal elegida.** Soja de una campaña cargada como de
   otra, o un subproducto confundido con el grano.
4. **Destino o planta equivocada.** Sobre todo en puertos con varias plantas
   de una misma empresa: el destinatario es correcto, pero el código de
   planta no.
5. **CPE vencida o sin el estado correcto.** Si el camión demora más de lo
   previsto o la carta quedó en un estado que no habilita el traslado, en
   destino no la pueden recibir.
6. **Problemas de inscripción de algún actor.** Un CUIT con situación
   irregular o sin la inscripción correspondiente puede trabar la CPE aunque
   el resto esté perfecto.
7. **Kilos estimados muy desfasados.** No tienen que ser exactos, pero un
   desfasaje grande contra la balanza genera observaciones.

### 5.2 El error que más duele: el que obliga a reemitir

Un error de tipeo se corrige. Un error de **fondo** no:

- La CPE se emite desde el origen; la planta no puede “arreglarla” en la
  garita.
- Si la CPE está en estado “con contingencia”, queda inhabilitada para
  circular hasta que se resuelva.
- Si el destino es otra planta, hay que hacer desvío o reemitir.
- Si el chofer cambió, hay que corregir la CPE o anular y volver a emitir.
- Si el cupo no coincide, la planta no puede inventar capacidad.

Por eso el costo real no es el minuto de lectura: es el **tiempo de ida y
vuelta** entre la garita, el transportista, el productor y el sistema de
emisión.

## 6. Por qué tarda tanto

### 6.1 El presupuesto de tiempo de una garita

Estimación de trabajo para un camión con el expediente completo:

| Tarea | Tiempo |
|---|---|
| Recibir y ordenar los documentos | 1–3 min |
| Verificar DNI y licencia | 1–3 min |
| Verificar cédula, seguro y VTV (chasis + acoplado) | 2–5 min |
| Verificar CPE y cupo | 2–4 min |
| Cruzar datos y detectar inconsistencias | 2–4 min |
| Tipear en el sistema de la planta | 2–6 min |
| Generar identificación interna y derivar | 1–2 min |
| **Total de trabajo (sin cola)** | **11–27 min** |
| **Total con cola y espera** | **20–45 min** |

Si el expediente está incompleto, se suma:

- Buscar al responsable: 5–15 min.
- Mandar fotos por WhatsApp y esperar respuesta: 10–30 min.
- Corregir/reemitir CPE: 30 min–24 h.
- Llamar a un supervisor: 5–20 min.
- Rechazar y reprogramar: 1 h–días.

### 6.2 La matemática de la cola

Una garita con un verificador y 10 minutos por camión atiende:

```text
60 min / 10 min = 6 camiones por hora
```

Si llegan 100 camiones en 12 horas:

```text
100 / 12 = 8,3 camiones por hora
8,3 > 6 → la cola crece
```

Para atender 8,3 por hora con 10 minutos por camión hacen falta:

```text
8,3 × 10 / 60 = 1,4 garitas
```

Y si el 5% de los camiones tiene una excepción de 30 minutos:

```text
tiempo efectivo = 0,95 × 10 + 0,05 × 30 = 11,5 min
capacidad = 60 / 11,5 = 5,2 camiones por hora
```

Con 500 camiones en 12 horas (41,7 por hora) y el mismo 5% de excepciones,
harían falta 8 garitas a 10 minutos por camión. La mayoría de las plantas no
tiene 8 garitas. Por eso el turno y la prevalidación son la única forma de
sostener el pico.

**El punto clave:** no hace falta que la verificación sea “muy lenta” para
que haya cola. Con una demanda alta y un proceso secuencial, 10 minutos por
camión alcanzan para saturar.

### 6.2.1 La escala de la región

La consigna del hackathon habla de más de **5.000 camiones por día** en picos
de cosecha. Notas de 2026 sobre el Gran Rosario hablan de hasta **14.000
camiones diarios** en los momentos más exigentes.

Si cada camión pasa 10 minutos por la garita:

```text
5.000 camiones × 10 min = 50.000 min/día = 833 horas/día
14.000 camiones × 10 min = 140.000 min/día = 2.333 horas/día
```

Aunque la verificación bajara a 2 minutos, 5.000 camiones seguirían
consumiendo **167 horas/día** de garita. No se resuelve agregando personas:
se resuelve prevalidando y dejando en la puerta solo la excepción.

En 2026, el 90% de los camiones ya llega a los puertos del Gran Rosario con
turno asignado. Eso ordena la demanda, pero corre el cuello de botella hacia
la garita y la validación documental: el camión llega “en regla” y aun así
puede quedar parado por un dato que no coincide.

### 6.3 El bucle de reproceso

El tiempo total no es “promedio + promedio”. Es:

```text
T_total = T_base + (P_falla × T_reparación) + efecto_cola
```

Un caso de 30 minutos no solo demora ese camión: bloquea la garita y atrasa
a los 3–5 camiones que están detrás. El costo real es la **cola que genera el
caso peor**, no el promedio.

### 6.4 Datos fragmentados y tipeo repetido

En el ingreso conviven, como mínimo:

- La CPE y el portal de ARCA.
- El SISA (estado de planta, stock, inscripciones).
- El STOP / turno (Santa Fe).
- El sistema de la planta (ERP, recepción, balanza, laboratorio).
- El sistema del transportista (TMS, planilla, WhatsApp).
- El sistema del productor/acopio que emitió la CPE.

El mismo dato se tipea 2–4 veces. Cada tipeo es una oportunidad de error. El
Manual de la SRT describe que el funcionario ingresa los datos en el sistema
del complejo; no dice que los reciba automáticamente. Esa es una de las
causas más concretas de la demora.

### 6.5 Falta de estándar entre plantas

No todas piden lo mismo:

- Una planta pide ART; otra, seguro de accidentes personales; otra, ambos.
- Una pide F931; otra, constancia de AFIP; otra, pago sindical.
- Una acepta cédula digital; otra pide impresión.
- Una exige curso CNRT; otra no.
- Una tiene cupo propio; otra usa STOP; otra usa una planilla.

El verificador tiene que recordar el checklist de **su** planta y, a veces,
el de varias plantas de la misma empresa. Eso agrega tiempo de decisión y
errores por omisión.

### 6.6 Factores humanos y de responsabilidad

- **Miedo a dejar pasar un documento inválido.** La firma del verificador
  tiene consecuencias; ante la duda, consulta al supervisor.
- **Turnos y fatiga.** En pico, la garita trabaja muchas horas seguidas; la
  atención al detalle baja.
- **Brecha digital.** Muchos choferes no manejan el portal de ARCA ni el
  celular con soltura; muestran fotos, capturas o papeles doblados.
- **Conectividad rural.** El campo y la ruta tienen señal irregular; la
  validación online se cae y hay que esperar.
- **Rotación.** El personal de garita cambia; el conocimiento del checklist
  se pierde.

### 6.7 La regulación no permite “hacer la vista gorda”

- La CPE es obligatoria para granos; sin ella no se puede respaldar el
  traslado.
- En Santa Fe, la Resolución APSV 47/26 establece que no se puede circular
  sin turno y dentro de la banda horaria para terminales, acopios y
  reacondicionamiento de agrograneles.
- La planta debe cargar la programación diaria en STOP; el turno es un
  código alfanumérico vinculado a la planta y al transportista.
- Hay multas y sanciones; la planta no puede “resolverlo” con una firma.
- La CPE tiene validez de 5 días y puede quedar inhabilitada por
  contingencia. No es un papel eterno.

### 6.8 Lo que **no** es la causa

Para no construir la solución equivocada:

- **No es solo “falta de escáner”.** La CPE ya es digital y igual frena por
  datos inconsistentes.
- **No es solo “el empleado es lento”.** El proceso lo obliga a leer, cruzar,
  tipear y resolver excepciones.
- **No es solo “papel”.** Aunque todo sea digital, si los datos no están
  integrados, el problema persiste.
- **No es solo “falta de turnos”.** El turno ordena la demanda, pero no
  valida el expediente.
- **No es un problema que se resuelva con un chatbot.** El verificador
  necesita datos correctos, no una conversación.

### 6.9 La conclusión

El ingreso tarda porque:

1. **Se valida un expediente, no un documento.**
2. **La validación es secuencial y bloquea todo el circuito.**
3. **Los datos están fragmentados y se tipean varias veces.**
4. **Un error de fondo obliga a un ida y vuelta con el origen.**
5. **La capacidad de la garita es menor que la demanda del pico.**
6. **La responsabilidad legal impide aceptar excepciones sin control.**

La buena noticia: los puntos 1, 2, 3 y 4 son automatizables en gran parte.
El 5 se resuelve con prevalidación y turnos. El 6 se resuelve con un registro
auditable y un humano en la excepción.

## 7. Qué se puede automatizar (y qué no)

### 7.1 Mapa de automatización

| Tarea | Automatizable | Cómo | Riesgo |
|---|---|---|---|
| Leer DNI, licencia, cédula, seguro, VTV, CPE | Alta | OCR / visión + extracción de campos | Baja si hay revisión humana en baja confianza |
| Verificar vencimientos | Alta | Reglas de fecha | Bajo |
| Cruzar patente, chofer, CUIT, planta | Alta | Reglas + normalización | Bajo |
| Verificar formato de CUIT/DNI/patente | Alta | Validadores | Bajo |
| Verificar estado de CPE | Media | QR/portal/API si existe | Medio: depende de acceso |
| Verificar cupo/turno | Media | STOP/QR/API | Medio: depende de acceso |
| Detectar documentos faltantes | Alta | Checklist por tipo de operación | Bajo |
| Detectar fotos ilegibles | Alta | Calidad de imagen + confianza | Bajo |
| Validar identidad visual | Media | Foto + comparación | Medio: privacidad y sesgo |
| Validar identidad biométrica | Baja (legal) | Reconocimiento facial | Alto: consentimiento, datos sensibles |
| Validar autenticidad legal | Baja | Registros oficiales | Alto: no hay API pública y hay responsabilidad |
| Inspeccionar el vehículo físico | Baja | Ojo humano | Alto: no es un problema de documentos |
| Evaluar calidad del grano | Baja | Laboratorio | Alto: no es documental |
| Resolver excepciones complejas | Media | Sugerencia + humano | Medio |

### 7.2 El modelo de semáforo

En la puerta no hace falta que el sistema “decida todo”. Hace falta que
separe:

- **Verde:** todos los controles pasaron con confianza alta. Se emite el QR
  de ingreso y la garita solo confirma identidad visual y patente. Objetivo:
  30–60 segundos.
- **Amarillo:** falta un dato, una foto está ilegible o una confianza es
  baja. Se abre una excepción con el campo exacto a revisar. El verificador
  mira solo eso, no todo el expediente.
- **Rojo:** falta un documento obligatorio, está vencido o hay una
  inconsistencia de fondo. No se puede dar ingreso; se muestra el motivo y
  quién debe corregirlo (transportista, productor, acopio, ARCA).

El semáforo no reemplaza al verificador: le cambia el trabajo de “leer todo”
a “resolver la excepción”.

### 7.3 El legajo digital

La unidad de automatización no es el viaje, es el **legajo**:

- **Persona:** DNI, licencia, CUIT, foto, vigencias.
- **Vehículo:** cédula, seguro, VTV, patentes, acoplado.
- **Empresa:** constancia AFIP, ART, F931, CNRT, libre deuda.
- **Viaje:** CPE, cupo, origen, destino, especie, campaña, kilos.
- **Evidencia:** imagen, campos extraídos, confianza, fuente, timestamp,
  quién revisó.

El legajo se prevalidación en origen (o días antes) y se actualiza solo
cuando vence un documento. En la puerta se consulta, no se reconstruye.

### 7.4 Qué prometer y qué no

**Se puede prometer:**

- Reducir el tiempo de garita en los casos verdes.
- Detectar errores antes de que el camión salga.
- Disminuir el reproceso y la cola.
- Dejar un registro auditable de qué se validó y con qué evidencia.
- Priorizar al humano en las excepciones.

**No se puede prometer (al menos en el MVP):**

- Validar autenticidad legal contra RENAPER/ANSV/AFIP.
- Reemplazar la inspección física del vehículo.
- Garantizar que un documento no es falsificado.
- Reconocimiento facial sin consentimiento y base legal.
- Resolver un CUIT irregular o una CPE mal emitida sin intervención humana.

## 8. Cómo medir “por qué tarda” en la cancha

Para el pitch necesitamos números propios, no solo estimaciones. Plan mínimo:

### 8.1 Qué medir

Por cada camión, registrar:

- `t_llegada`: hora de arribo a la playa/cola.
- `t_inicio_garita`: cuándo empieza la atención.
- `t_fin_garita`: cuándo termina el ingreso.
- `t_precalado`, `t_calada`, `t_lab`, `t_balanza_bruto`, `t_descarga`,
  `t_balanza_tara`, `t_egreso`.
- `n_documentos`: cuántos documentos se revisaron.
- `n_faltantes`: cuántos faltaban.
- `n_errores`: cuántos datos no coincidían.
- `tipo_error`: código de la taxonomía de la sección 5.
- `t_reparacion`: cuánto tardó la corrección.
- `resultado`: verde / amarillo / rojo.
- `quien_resolvio`: chofer, transportista, productor, garita, supervisor.

### 8.2 Fórmulas

```text
tiempo_garita = t_fin_garita - t_inicio_garita
tiempo_en_planta = t_egreso - t_llegada
tiempo_muerto = tiempo_en_planta - tiempo_garita - tiempo_descarga
first_pass_yield = camiones_sin_error / camiones_totales
tasa_rechazo_cpe = camiones_con_error_cpe / camiones_totales
```

### 8.3 Muestra

- 30–50 camiones.
- Al menos 2 turnos (mañana y tarde).
- Al menos 1 día de pico.
- Registrar también los casos que se resuelven por WhatsApp o por teléfono.
- Entrevistar al verificador: “¿qué es lo que más te hace perder tiempo?”,
  “¿qué documento falta más?”, “¿qué error ves más seguido?”.

### 8.4 Benchmark de referencia

Un proveedor de ERP para acopios plantea como objetivo:

- Tiempo de camión en planta: **< 60–90 min**.
- Rechazos por CPE: **< 0,5%**.
- Utilización de balanza en pico: **> 75%**.
- Diferencia pesaje vs. romaneo: **< 0,3%**.
- Entregas útiles por jornada: **+15–25%** vs. base.

No son números nuestros, pero sirven como vara para el pitch y para el
piloto.

## 9. Implicancias para Sorgo

### 9.1 El alcance del MVP cambia

La validación no es solo DNI + licencia + CUIT. Para que el silo pueda
prescindir del chequeo manual, el legajo mínimo tiene que incluir:

- **Persona:** DNI, licencia (clase correcta), CUIT.
- **Vehículo:** cédula del chasis y del acoplado, seguro, VTV/RTO.
- **Carga:** CPE, cupo/turno, especie, campaña, kilos, patente.
- **Empresa:** constancia de AFIP/ART/CNRT según la planta.

En el MVP se puede empezar por lo que más frena:

1. **CPE + cupo + patente + chofer** (cruce de datos).
2. **DNI + licencia** (identidad y habilitación).
3. **Cédula + seguro + VTV** (vehículo).
4. **Legajo de empresa** (si la planta lo pide).

### 9.2 Qué mostramos en la demo

- Un caso **verde**: el camión llega con todo prevalidado; el operador
  escanea el QR y da ingreso en menos de 1 minuto.
- Un caso **amarillo**: la patente del acoplado no coincide; el sistema
  muestra el campo exacto y el operador resuelve en 30 segundos con el
  transportista.
- Un caso **rojo**: la VTV está vencida; el sistema bloquea y explica qué
  falta. No se pierde tiempo discutiendo.

### 9.3 El pitch en una frase

> Hoy una persona revisa papeles durante 10–20 minutos por camión y, si un
> dato no coincide, el camión se queda esperando. Sorgo prevalida el legajo
> con OCR, cruza la CPE, el turno y los documentos del vehículo, y en la
> puerta deja un semáforo: verde pasa, amarillo revisa un campo, rojo vuelve
> al origen. El verificador deja de buscar papeles y se dedica a la excepción.

## Anexo A. Checklist de garita para digitalizar

Secuencia mínima que el sistema tiene que resolver antes de dar ingreso:

1. **Turno/cupo**
   - [ ] Código existe.
   - [ ] Es para la planta correcta.
   - [ ] Es para la fecha/banda correcta.
   - [ ] La patente coincide.
   - [ ] No está usado.

2. **CPE**
   - [ ] Existe y está activa.
   - [ ] Está vigente.
   - [ ] El CUIT del transportista coincide.
   - [ ] El CUIT/nombre del chofer coincide.
   - [ ] La patente del chasis y del acoplado coinciden.
   - [ ] El origen y el destino coinciden.
   - [ ] La planta/código de destino coincide.
   - [ ] Especie, campaña y kilos son coherentes.
   - [ ] El cupo de la CPE coincide con el turno.
   - [ ] No está duplicada.

3. **Identidad**
   - [ ] DNI legible.
   - [ ] Nombre y apellido coinciden con licencia y CPE.
   - [ ] Foto coherente con la persona.
   - [ ] CUIT del chofer coincide.

4. **Licencia**
   - [ ] Vigente.
   - [ ] Subclase compatible con la unidad.
   - [ ] Sin restricciones incompatibles.
   - [ ] Si es interjurisdiccional, habilitación/curso si la planta lo pide.

5. **Vehículo**
   - [ ] Cédula del chasis.
   - [ ] Cédula del acoplado.
   - [ ] Patente física coincide.
   - [ ] Seguro vigente y pago al día.
   - [ ] VTV/RTO del chasis y del acoplado vigentes.
   - [ ] El acoplado físico es el declarado.

6. **Empresa (si la planta lo pide)**
   - [ ] Constancia de AFIP vigente.
   - [ ] ART vigente con el chofer incluido.
   - [ ] F931 del mes anterior.
   - [ ] Pago sindical / libre deuda.
   - [ ] Curso CNRT.
   - [ ] Seguro de RC / no repetición.

7. **Carga física**
   - [ ] La patente del camión es la del turno.
   - [ ] La especie declarada coincide con lo que se ve.
   - [ ] Los kilos estimados son razonables.
   - [ ] La fumigación está declarada si corresponde.

**Resultado:**

- **Verde:** todos los puntos críticos pasan y la confianza es alta.
- **Amarillo:** hay un punto no crítico o de baja confianza; revisar solo ese
  punto.
- **Rojo:** falta un documento obligatorio, está vencido o hay una
  inconsistencia de fondo; no se da ingreso.

## 9.4 Referencias internas

- Motor de documentos de Wade:
  `/home/teti/Archivos/Thorque/wade/wade-back/src/vehicleDocs/`
- Módulo/cola de documentos:
  `/home/teti/Archivos/Thorque/wade/wade-back/src/modules/vehicleDocument/`
- Spec de documentos de vehículo:
  `/home/teti/Archivos/Thorque/wade/wade-front-web/specs/004-vehicle-documents/plan.md`
- Ejemplos reales de licencia, seguro y cédula:
  `/home/teti/Archivos/Thorque/wade/licenciasData/` (solo prueba local, no
  commitear).
- Ejemplo real de CPE aportado por el equipo:
  `docs/ejemplos-documentos/WhatsApp Image 2026-11-28 at 11.42.22 AM.jpeg`
  (ignorado por git; tiene datos reales, no publicar).
- Muestras ficticias y ground truth: [`ejemplos-documentos/`](ejemplos-documentos/README.md).
- Plan de reuso: [`reuso-wade.md`](reuso-wade.md).

## 10. Fuentes

1. ARCA/AFIP, *Carta de porte electrónica de granos — Qué es*:
   <https://www.afip.gob.ar/actividadesAgropecuarias/sector-agro/carta-porte-electronica/carta-porte-granos/que-es.asp>
2. ARCA/AFIP, *Carta de porte electrónica de granos — Sujetos*:
   <https://www.afip.gob.ar/actividadesAgropecuarias/sector-agro/carta-porte-electronica/carta-porte-granos/sujetos.asp>
3. ARCA/AFIP, *Carta de porte electrónica de granos — Intervinientes*:
   <https://www.afip.gob.ar/actividadesAgropecuarias/sector-agro/carta-porte-electronica/carta-porte-granos/intervinientes.asp>
4. ARCA/AFIP, *Presentación CPE — Casos prácticos* (PDF):
   <https://www.afip.gov.ar/actividadesAgropecuarias/documentos/Presentacion-CPE-Casos%20practicos.pdf>
5. ARCA/AFIP, *Emisión y confirmación de CPE Automotor* (PDF):
   <https://www.afip.gov.ar/actividadesAgropecuarias/sector-agro/carta-porte-electronica/carta-porte-granos/ayuda/documentos/Emision-y-confirmacion-CPE.pdf>
6. ARCA/AFIP, *Presentación Carta de Porte Electrónica 2021* (PDF):
   <https://www.afip.gob.ar/actividadesAgropecuarias/documentos/Presentacion-Carta-Porte-Electronica-2021-06-30.pdf>
7. SRT, *Manual de Buenas Prácticas — Transporte Automotor de Cereales* (PDF):
   <http://publicaciones.srt.gob.ar/Publicaciones/2022/mbp_2022_transautomotor_cereales.pdf>
8. SRT, *Manual de Buenas Prácticas — Transportistas de Cereales en Terminales Portuarias* (PDF):
   <http://publicaciones.srt.gob.ar/Publicaciones/2022/mbp_2022_transp_cerport.pdf>
9. Santa Fe, *Resolución APSV 47/26* (texto publicado en EcoField):
   <https://www.ecofield.net/Legales/SantaFe/res47-26_APSV_SFE.htm>
10. Santa Fe, *Ley Provincial 13.133/2010*:
    <https://www.santafe.gob.ar/index.php/web/content/view/full/231579>
11. Argentina.gob.ar, *Clases y subclases de licencias*:
    <https://www.argentina.gob.ar/seguridadvial/licencianacional/clasesysubclases>
12. Argentina.gob.ar, *Documentación obligatoria para circular*:
    <https://www.argentina.gob.ar/seguridadvial/licencianacional/documentacion>
13. Argentina.gob.ar, *Características y medidas de seguridad del DNI*:
    <https://www.argentina.gob.ar/interior/dni/caracteristicas-y-medidas-de-seguridad-de-tu-dni>
14. Argentina.gob.ar, *Cédulas digitales del vehículo*:
    <https://www.argentina.gob.ar/miargentina/servicios/cedulas-de-tu-vehiculo-digital>
15. Argentina.gob.ar, *Nuevo modelo de Licencia Nacional de Conducir*:
    <https://www.argentina.gob.ar/seguridadvial/licencianacional/nuevomodelo>
16. AFIP/ARCA, *Constancia de inscripción*:
    <https://www.afip.gov.ar/genericos/cinscripcion/archivocompleto.asp>
17. Yara Argentina, *Requisitos para el ingreso de transportistas — Planta San Nicolás* (PDF):
    <https://www.yara.com.ar/siteassets/recomendaciones-de-transportistas.pdf/>
18. Palmar S.A., *Requisitos para ingreso de camiones para carga de productos* (PDF):
    <https://www.palmarsa.com.ar/multimedia/files/requisitos-para-ingreso-de-camiones-para-carga.pdf>
19. AgroMove, *Carta de porte electrónica para granos*:
    <https://agromove.com.ar/camiones/carta-de-porte-electronica-granos-arca>
20. Physis, *Errores en la carta de porte (ARCA): por qué se frena la operación*:
    <https://physis.com.ar/errores-en-la-carta-de-porte-arca-que-frenan-la-operacion/>
21. Physis, *ERP de acopio: turnos, cupos y Carta de Porte (ARCA) sin colas*:
    <https://physis.com.ar/erp-de-acopio-turnos-cupos-y-carta-de-porte-arca-sin-colas/>
22. GlobalPorts, *Pulso y Stop 5.0: guía para transportistas en el Gran Rosario*:
    <https://www.globalports.com.ar/pulso-stop-5-0-guia-transportistas-gran-rosario/>
23. Infobae, *Actualizan los requisitos documentales del transporte de granos y derivados*:
    <https://www.infobae.com/movant/2026/02/11/actualizan-los-requisitos-documentales-del-transporte-de-granos-y-derivados/>
24. Infocampo, *Operativo Cosecha 2026: el 90% de los camiones ya llega con turno*:
    <https://www.infocampo.com.ar/santa-fe-lanzo-el-operativo-cosecha-2026-y-afirma-que-la-logistica-de-camiones-ya-esta-casi-100-ordenada/>
25. Argentina.gob.ar, *Eliminación del RUTA*:
    <https://www.argentina.gob.ar/transporte/avances-en-el-transporte-automotor/eliminacion-del-ruta>
26. Ruralnet, *Cosecha récord 2026: los puertos del Gran Rosario esperan hasta
    14.000 camiones diarios*:
    <https://ruralnet.com.ar/cosecha-record-2026-camiones-puertos-gran-rosario/>
27. Boletín Oficial, *Disposición ANSV 54/2025* (licencias profesionales
    interjurisdiccionales C, D y E):
    <https://www.boletinoficial.gob.ar/detalleAviso/primera/333382/20251024>
28. Acopiadores de Córdoba, *Formulario de Asignación de Cupos de Descarga —
    Resolución Provincial 25/2013*:
    <http://www.acopiadorescba.com/content/circulares-digitales/impuestos-provinciales/santa-fe/formulario-de-asignacion-de-cupos-de-descarga-resolucion-provincial-no-25-2013>
29. Agrofy News, *Ya es oficial el nuevo sistema de turnos para la descarga
    en puertos* (código alfanumérico del cupo en el CTG):
    <https://news.agrofy.com.ar/noticia/165686/ya-es-oficial-nuevo-sistema-turnos-descarga-puertos>
