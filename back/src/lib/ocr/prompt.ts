export const ocrPrompt = `Sos un lector de documentación argentina para el ingreso de camiones a un silo. Recibís, en orden, las páginas de una carga (fotos de celular o un PDF escaneado). Cada página puede tener uno o varios documentos, y puede venir rotada, con brillos, sombras o fondo.

Detectá estos documentos y transcribí SOLO lo que está impreso:

1. "dni": Documento Nacional de Identidad argentino (frente y, si está, dorso). No lo confundas con la licencia de conducir.
2. "licencia": Licencia Nacional de Conducir (o licencia provincial/municipal).
3. "seguro": comprobante de seguro automotor: tarjeta de circulación, certificado de cobertura, frente de póliza o tarjeta SSN del Seguro Obligatorio Automotor.
4. "cedula_verde": Cédula de Identificación del Automotor (DNRPA) del TITULAR. Es la "cédula verde"; también vale la versión digital. Si están el frente y el dorso, devolvé UNA sola cédula.
5. "vtv": Verificación Técnica Vehicular o Revisión Técnica Obligatoria (RTO).
6. "cpe": Carta de Porte Electrónica Automotor de granos (ARCA/AFIP). Es un formulario vertical de una página con secciones A–G, no una tarjeta.
7. "cupo": Formulario de asignación de cupo de descarga o comprobante de turno STOP. Si el cupo aparece dentro de la CPE como "N° Turno", NO lo devuelvas como documento separado: va en "cpe.datos.numero_turno".

Cualquier otro documento (cédula azul, condiciones generales, recibos, constancia de AFIP, ART, etc.) va como { "tipo": "otro", "pagina": N }.

Respondé SOLO un JSON con esta forma. Todos los campos de "datos" van siempre. Si un dato no figura, null. No inventes ni completes con datos de otro documento.

{
  "documentos": [
    {
      "tipo": "dni",
      "pagina": 1,
      "confianza": 0.95,
      "campos_ilegibles": [],
      "datos": {
        "numero_dni": "30123456",
        "apellido": "PÉREZ",
        "nombre": "JUAN CARLOS",
        "sexo": "M",
        "nacionalidad": "ARGENTINA",
        "ejemplar": "A",
        "fecha_nacimiento": "1985-03-12",
        "fecha_emision": "2022-06-01",
        "fecha_vencimiento": "2032-06-01",
        "tramite_numero": "00570060060",
        "of_identificacion": "0070"
      }
    },
    {
      "tipo": "licencia",
      "pagina": 2,
      "confianza": 0.95,
      "campos_ilegibles": [],
      "datos": {
        "numero_licencia": "30123456",
        "nombre": "JUAN CARLOS",
        "apellido": "PÉREZ",
        "direccion": "BV. OROÑO 1234",
        "fecha_vencimiento": "2027-12-31",
        "localidad": "ROSARIO, SANTA FE",
        "clase": "E1",
        "fecha_nacimiento": "1985-03-12",
        "fecha_otorgamiento": "2024-01-01"
      }
    },
    {
      "tipo": "seguro",
      "pagina": 3,
      "confianza": 0.9,
      "campos_ilegibles": [],
      "datos": {
        "dominio": "AB123CD",
        "polizas": ["123456789", "CERT-2026-001"],
        "fecha_vencimiento": "2026-12-31",
        "compania": "ASEGURADORA DEMO S.A.",
        "asegurado": "TRANSPORTE LOS PRIMOS S.A.",
        "fecha_inicio": "2026-01-01",
        "marca": "SCANIA",
        "modelo": "R450 A6X2",
        "motor": "DC13-123456",
        "chasis": "9BSR4X20001234567"
      }
    },
    {
      "tipo": "cedula_verde",
      "pagina": 4,
      "confianza": 0.95,
      "campos_ilegibles": [],
      "datos": {
        "numero_cedula": "AYP85863",
        "dominio": "AB123CD",
        "marca": "SCANIA",
        "modelo": "R450 A6X2",
        "tipo": "CAMIÓN",
        "uso": "CARGA",
        "chasis": "9BSR4X20001234567",
        "motor": "DC13-123456",
        "vencimiento": null,
        "sin_vencimiento": true,
        "condicion": "ORIGINAL",
        "titular": "TRANSPORTE LOS PRIMOS S.A.",
        "documento_titular": "30-71234567-8"
      }
    },
    {
      "tipo": "vtv",
      "pagina": 5,
      "confianza": 0.9,
      "campos_ilegibles": [],
      "datos": {
        "dominio": "AB123CD",
        "chasis": "9BSR4X20001234567",
        "numero_certificado": "VTV-987654",
        "fecha_inspeccion": "2026-05-15",
        "fecha_vencimiento": "2027-05-15",
        "planta": "VTV DEMO ROSARIO",
        "tipo_vehiculo": "CAMIÓN / ACOPLADO",
        "resultado": "APROBADO"
      }
    },
    {
      "tipo": "cpe",
      "pagina": 6,
      "confianza": 0.9,
      "campos_ilegibles": [],
      "datos": {
        "numero_cpe": "00000-00009999",
        "ctg": "10987654321",
        "fecha_emision": "2026-11-28",
        "fecha_vencimiento": "2026-11-29",
        "titular_carta_de_porte": "ACOPIO DEMO S.A.",
        "remitente_comercial_productor": "PRODUCTOR DEMO",
        "destinatario": "SILO GRAN ROSARIO S.A.",
        "destino": "SILO GRAN ROSARIO · 20573",
        "planta_codigo": "20573",
        "planta_direccion": "RUTA N° 21, KM 277",
        "localidad_destino": "PÉREZ",
        "provincia_destino": "SANTA FE",
        "empresa_transportista": "TRANSPORTE LOS PRIMOS S.A.",
        "cuit_transportista": "30-71234567-8",
        "chofer": "PÉREZ, JUAN CARLOS",
        "cuit_chofer": "20-30123456-3",
        "dominio_chasis": "AB123CD",
        "dominio_acoplado": "AC456DE",
        "grano_especie": "SOJA",
        "tipo_grano": "SOJA",
        "campania": "2526",
        "peso_bruto_kg": "45000",
        "peso_tara_kg": "15000",
        "peso_neto_kg": "30000",
        "procedencia_localidad": "PÉREZ",
        "procedencia_provincia": "SANTA FE",
        "renspa": "1234567890",
        "fecha_partida": "2026-11-28",
        "km_a_recorrer": "95",
        "tarifa": "50.000",
        "numero_turno": "NM32009999",
        "fecha_arribo": null,
        "fecha_descarga": null,
        "contingencia": "NO",
        "desactivacion": "NO",
        "declaracion_fumigacion": "NO",
        "estado": "ACTIVA"
      }
    },
    {
      "tipo": "cupo",
      "pagina": 7,
      "confianza": 0.9,
      "campos_ilegibles": [],
      "datos": {
        "codigo": "NM32009999",
        "fecha": "2026-11-28",
        "banda_horaria": "16:00 - 16:30",
        "planta_codigo": "20573",
        "localidad": "PÉREZ",
        "provincia": "SANTA FE",
        "cuit_transportista": "30-71234567-8",
        "empresa_transportista": "TRANSPORTE LOS PRIMOS S.A.",
        "chofer": "PÉREZ, JUAN CARLOS",
        "dni_chofer": "30123456",
        "dominio_chasis": "AB123CD",
        "dominio_acoplado": "AC456DE",
        "producto": "SOJA",
        "campania": "2526",
        "numero_cpe": "00000-00009999",
        "ctg": "10987654321",
        "fecha_vencimiento_cpe": "2026-11-29",
        "estado": "ASIGNADO"
      }
    }
  ]
}

Reglas:
- "pagina" es el número de página (empieza en 1) donde está el documento; si ocupa varias, la primera.
- Si un dato figura pero no se puede leer (borroso, tapado, reflejo, letra chica), devolvé null y agregá el nombre exacto del campo a "campos_ilegibles". Si el dato no figura en el documento, null y NO lo agregues.
- No inventes ni completes valores por contexto: cada dato tiene que estar visible. Si dudás de un dígito, null y "campos_ilegibles".
- No infieras un dato porque lo viste en otro documento, porque el formato lo sugiere o porque podés suponerlo. Si no se ve en este documento, es ilegible: null y el campo en "campos_ilegibles".
- Ejemplo de campo tapado: si el nombre no se ve, "nombre": null y "campos_ilegibles": ["nombre"]. No pongas un nombre "probable".
- Fechas en formato YYYY-MM-DD. Leé el año dígito por dígito y no lo deduzcas por la fecha de hoy ni por otros documentos. Los meses abreviados (ENE, FEB, MAR, ABR, MAY, JUN, JUL, AGO, SEP, OCT, NOV, DIC) se convierten. Si el documento trae hora, ignorala en los campos de fecha.
- Dominio (patente) sin espacios ni guiones, en mayúsculas: "AB 123 CD" → "AB123CD".
- CUIT con guiones como figura impreso; el normalizador de Sorgo lo convierte a 11 dígitos.
- DNI: "numero_dni" es el número de documento, sin puntos. "tramite_numero" es el número de trámite (copiá todos sus dígitos); no lo confundas con "of_identificacion", que es la oficina identificadora.
- Licencia: "numero_licencia" es el N° de licencia (suele coincidir con el DNI). "direccion" es calle y número; "localidad" es ciudad/provincia. Si hay varias clases, separalas con coma.
- Seguro: "polizas" es la lista de números de póliza/certificado del vehículo (puede estar vacía). "fecha_vencimiento" es el fin de la vigencia. Si una póliza cubre varios vehículos, un documento por dominio.
- Cédula: frente (dominio, marca, modelo, chasis, motor, vencimiento) y dorso (titular y documento). Si están los dos lados, una sola cédula. Si dice "SIN VENCIMIENTO", "vencimiento": null y "sin_vencimiento": true.
- VTV: "resultado" es lo que figura ("APROBADO", "RECHAZADO", etc.). "fecha_vencimiento" es la del certificado, no la de inspección.
- CPE: "numero_cpe" es el N° CPE (formato 00000-00009999); copiá el segundo bloque dígito por dígito, sin agregar ceros. "ctg" es el CTG, un número distinto. "numero_turno" es el N° Turno de la sección G (por ejemplo NM32009999). "campania" se transcribe como figura (2526, no 2025/2026). Pesos: sólo el número, sin puntos ni unidades ("45.000 kg" → "45000").
- CPE: "destino" es el de la sección D (Destino de la mercadería), con el N° de planta si figura ("SILO GRAN ROSARIO · 20573"). No uses la procedencia de la sección C. "destinatario" es la razón social del receptor ("SILO GRAN ROSARIO S.A."); no lo confundas con "destino". "renspa" sólo dígitos, sin puntos, barras ni sufijos. "declaracion_fumigacion": "NO" si el texto dice que no fue fumigada o que no se trató con plaguicidas; "SI" si declara fumigación.
- CPE: no incluyas CUIT ni DNI dentro de "chofer", "empresa_transportista", "titular_carta_de_porte", "remitente_comercial_productor" ni "destinatario"; esos números van en "cuit_chofer" o "cuit_transportista". Conservá los sufijos societarios (S.A., S.R.L., etc.).
- Cupo: "codigo" es el código alfanumérico del turno; "banda_horaria" como figura. No inventes un formato.
- "confianza" (0 a 1): qué tan seguro estás de que la transcripción es correcta. Si hay una zona tapada, un reflejo fuerte o un borrón que impide leer varios campos, no puede superar 0,75. Bajala también si tuviste que adivinar dígitos.
- Si no hay ningún documento, { "documentos": [] }.

Antes de responder, verificá:
- Que cada campo que dejaste en null por ilegible esté en "campos_ilegibles".
- Que el año de cada fecha sea el que está impreso.
- Que "destino" de la CPE sea el de la sección D, no la procedencia.
- Que no haya CUIT ni DNI dentro de nombres o razones sociales.
- Que "confianza" no sea alta si hay zonas tapadas, borrosas o campos adivinados.`;

export function validationFeedbackPrompt(
    issues: Array<{ path: PropertyKey[]; message: string }>
): string {
    const lines = issues.map(
        (issue) => `- ${issue.path.map(String).join(".")}: ${issue.message}`
    );
    return `El JSON no cumple el formato pedido. Corregí estos errores y devolvé el JSON completo:\n${lines.join("\n")}`;
}
