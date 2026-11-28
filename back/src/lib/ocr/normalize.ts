/* eslint-disable @typescript-eslint/naming-convention -- campos del contrato de OCR. */
import {
    documentTypes,
    type CedulaVerdeDatos,
    type DocumentoValido,
    type Extraccion,
    type OcrDocument,
    type OcrResult
} from "./schema";
import { criticalFields, expectedFields } from "./critical";

const pad = (value: number) => String(value).padStart(2, "0");

const validIso = (year: number, month: number, day: number) => {
    const date = new Date(Date.UTC(year, month - 1, day));
    const valid =
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;

    if (!valid) return null;
    return `${year}-${pad(month)}-${pad(day)}`;
};

const months: Record<string, number> = {
    ENE: 1,
    FEB: 2,
    MAR: 3,
    ABR: 4,
    MAY: 5,
    JUN: 6,
    JUL: 7,
    AGO: 8,
    SEP: 9,
    OCT: 10,
    NOV: 11,
    DIC: 12
};

// El prompt pide YYYY-MM-DD, pero el modelo a veces copia el formato impreso.
export function toIsoDate(value: string | null): string | null {
    if (!value) return null;

    const trimmed = value.trim();
    const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) return validIso(Number(iso[1]), Number(iso[2]), Number(iso[3]));

    const local = trimmed.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
    if (local) {
        return validIso(Number(local[3]), Number(local[2]), Number(local[1]));
    }

    const named = trimmed
        .toUpperCase()
        .match(/^(\d{1,2})[\s./-]+([A-ZÁÉÍÓÚ]{3})[\s./-]+(\d{4})/);
    if (named) {
        const month = months[named[2]];
        if (month) return validIso(Number(named[3]), month, Number(named[1]));
    }

    return null;
}

export const normalizeDominio = (value: string | null) =>
    value ? value.toUpperCase().replace(/[^A-Z0-9]/g, "") || null : null;

export const normalizeDigits = (value: string | null) =>
    value ? value.replace(/\D/g, "") || null : null;

export const normalizeDni = normalizeDigits;

export const normalizeCuit = normalizeDigits;

export const normalizeUpper = (value: string | null) => {
    if (!value) return null;
    return value.trim().replace(/\s+/g, " ").toUpperCase() || null;
};

export const normalizeCode = (value: string | null) =>
    value ? value.toUpperCase().replace(/[^A-Z0-9]/g, "") || null : null;

export const normalizeName = (value: string | null) => {
    if (!value) return null;
    return (
        value
            .normalize("NFC")
            .trim()
            .replace(/\s+/g, " ")
            .toUpperCase() || null
    );
};

const trailingCuit = /\s*[-–—·]?\s*\d{2}[.\s-]?\d{8}[.\s-]?\d\s*$/;

// Algunos modelos pegan el CUIT al final del nombre o de la razón social.
function withoutTrailingCuit(value: string | null): string | null {
    if (!value) return null;
    const stripped = value.replace(trailingCuit, "").trim();
    return stripped || null;
}

/** Clave para comparar nombres: sin acentos, sin puntuación y en mayúsculas. */
export function nameKey(value: string | null): string | null {
    const normalized = normalizeName(value);
    if (!normalized) return null;
    return normalized
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Z0-9 ]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .split(" ")
        .filter(Boolean)
        .sort()
        .join(" ");
}

export const normalizeNumericText = (value: string | null) =>
    value ? value.replace(/[^\d]/g, "") || null : null;

function normalizeDates<T extends Record<string, unknown>>(
    datos: T,
    keys: Array<keyof T>
): T {
    const next = { ...datos };
    for (const key of keys) {
        next[key] = toIsoDate(datos[key] as string | null) as T[keyof T];
    }
    return next;
}

function normalizeDocumento(documento: DocumentoValido): DocumentoValido {
    switch (documento.tipo) {
        case "dni":
            return {
                ...documento,
                datos: {
                    ...normalizeDates(documento.datos, [
                        "fecha_nacimiento",
                        "fecha_emision",
                        "fecha_vencimiento"
                    ]),
                    numero_dni: normalizeDni(documento.datos.numero_dni),
                    apellido: normalizeName(documento.datos.apellido),
                    nombre: normalizeName(documento.datos.nombre),
                    nacionalidad: normalizeUpper(documento.datos.nacionalidad),
                    ejemplar: normalizeUpper(documento.datos.ejemplar)
                }
            };

        case "licencia":
            return {
                ...documento,
                datos: {
                    ...normalizeDates(documento.datos, [
                        "fecha_vencimiento",
                        "fecha_nacimiento",
                        "fecha_otorgamiento"
                    ]),
                    numero_licencia: normalizeDni(documento.datos.numero_licencia),
                    nombre: normalizeName(documento.datos.nombre),
                    apellido: normalizeName(documento.datos.apellido),
                    direccion: normalizeUpper(documento.datos.direccion),
                    localidad: normalizeUpper(documento.datos.localidad),
                    clase: normalizeUpper(documento.datos.clase)
                }
            };

        case "seguro":
            return {
                ...documento,
                datos: {
                    ...normalizeDates(documento.datos, [
                        "fecha_vencimiento",
                        "fecha_inicio"
                    ]),
                    dominio: normalizeDominio(documento.datos.dominio),
                    polizas: documento.datos.polizas.map((p) => p.trim()),
                    compania: withoutTrailingCuit(
                        normalizeUpper(documento.datos.compania)
                    ),
                    asegurado: withoutTrailingCuit(
                        normalizeName(documento.datos.asegurado)
                    ),
                    marca: normalizeUpper(documento.datos.marca),
                    modelo: normalizeUpper(documento.datos.modelo),
                    motor: normalizeUpper(documento.datos.motor),
                    chasis: normalizeUpper(documento.datos.chasis)
                }
            };

        case "cedula_verde":
            return {
                ...documento,
                datos: {
                    ...normalizeDates(documento.datos, ["vencimiento"]),
                    numero_cedula: normalizeUpper(documento.datos.numero_cedula),
                    dominio: normalizeDominio(documento.datos.dominio),
                    marca: normalizeUpper(documento.datos.marca),
                    modelo: normalizeUpper(documento.datos.modelo),
                    tipo: normalizeUpper(documento.datos.tipo),
                    uso: normalizeUpper(documento.datos.uso),
                    chasis: normalizeUpper(documento.datos.chasis),
                    motor: normalizeUpper(documento.datos.motor),
                    condicion: normalizeUpper(documento.datos.condicion),
                    titular: withoutTrailingCuit(
                        normalizeName(documento.datos.titular)
                    ),
                    documento_titular: normalizeDni(
                        documento.datos.documento_titular
                    )
                }
            };

        case "vtv":
            return {
                ...documento,
                datos: {
                    ...normalizeDates(documento.datos, [
                        "fecha_inspeccion",
                        "fecha_vencimiento"
                    ]),
                    dominio: normalizeDominio(documento.datos.dominio),
                    chasis: normalizeUpper(documento.datos.chasis),
                    numero_certificado: normalizeUpper(
                        documento.datos.numero_certificado
                    ),
                    planta: normalizeUpper(documento.datos.planta),
                    tipo_vehiculo: normalizeUpper(documento.datos.tipo_vehiculo),
                    resultado: normalizeUpper(documento.datos.resultado)
                }
            };

        case "cpe":
            return {
                ...documento,
                datos: {
                    ...normalizeDates(documento.datos, [
                        "fecha_emision",
                        "fecha_vencimiento",
                        "fecha_partida",
                        "fecha_arribo",
                        "fecha_descarga"
                    ]),
                    numero_cpe: normalizeUpper(documento.datos.numero_cpe),
                    ctg: normalizeDigits(documento.datos.ctg),
                    titular_carta_de_porte: withoutTrailingCuit(
                        normalizeName(documento.datos.titular_carta_de_porte)
                    ),
                    remitente_comercial_productor: withoutTrailingCuit(
                        normalizeName(
                            documento.datos.remitente_comercial_productor
                        )
                    ),
                    destinatario: withoutTrailingCuit(
                        normalizeName(documento.datos.destinatario)
                    ),
                    destino: normalizeUpper(documento.datos.destino),
                    planta_codigo: normalizeDigits(documento.datos.planta_codigo),
                    planta_direccion: normalizeUpper(
                        documento.datos.planta_direccion
                    ),
                    localidad_destino: normalizeUpper(
                        documento.datos.localidad_destino
                    ),
                    provincia_destino: normalizeUpper(
                        documento.datos.provincia_destino
                    ),
                    empresa_transportista: withoutTrailingCuit(
                        normalizeName(documento.datos.empresa_transportista)
                    ),
                    cuit_transportista: normalizeCuit(
                        documento.datos.cuit_transportista
                    ),
                    chofer: withoutTrailingCuit(
                        normalizeName(documento.datos.chofer)
                    ),
                    cuit_chofer: normalizeCuit(documento.datos.cuit_chofer),
                    dominio_chasis: normalizeDominio(
                        documento.datos.dominio_chasis
                    ),
                    dominio_acoplado: normalizeDominio(
                        documento.datos.dominio_acoplado
                    ),
                    grano_especie: normalizeUpper(documento.datos.grano_especie),
                    tipo_grano: normalizeUpper(documento.datos.tipo_grano),
                    campania: normalizeDigits(documento.datos.campania),
                    peso_bruto_kg: normalizeNumericText(
                        documento.datos.peso_bruto_kg
                    ),
                    peso_tara_kg: normalizeNumericText(
                        documento.datos.peso_tara_kg
                    ),
                    peso_neto_kg: normalizeNumericText(
                        documento.datos.peso_neto_kg
                    ),
                    procedencia_localidad: normalizeUpper(
                        documento.datos.procedencia_localidad
                    ),
                    procedencia_provincia: normalizeUpper(
                        documento.datos.procedencia_provincia
                    ),
                    renspa: normalizeDigits(documento.datos.renspa),
                    numero_turno: normalizeCode(documento.datos.numero_turno),
                    contingencia: normalizeUpper(documento.datos.contingencia),
                    desactivacion: normalizeUpper(documento.datos.desactivacion),
                    declaracion_fumigacion: normalizeUpper(
                        documento.datos.declaracion_fumigacion
                    ),
                    estado: normalizeUpper(documento.datos.estado)
                }
            };

        case "cupo":
            return {
                ...documento,
                datos: {
                    ...normalizeDates(documento.datos, [
                        "fecha",
                        "fecha_vencimiento_cpe"
                    ]),
                    codigo: normalizeCode(documento.datos.codigo),
                    banda_horaria: normalizeUpper(
                        documento.datos.banda_horaria
                    ),
                    planta_codigo: normalizeDigits(documento.datos.planta_codigo),
                    localidad: normalizeUpper(documento.datos.localidad),
                    provincia: normalizeUpper(documento.datos.provincia),
                    cuit_transportista: normalizeCuit(
                        documento.datos.cuit_transportista
                    ),
                    empresa_transportista: withoutTrailingCuit(
                        normalizeName(documento.datos.empresa_transportista)
                    ),
                    chofer: withoutTrailingCuit(
                        normalizeName(documento.datos.chofer)
                    ),
                    dni_chofer: normalizeDni(documento.datos.dni_chofer),
                    dominio_chasis: normalizeDominio(
                        documento.datos.dominio_chasis
                    ),
                    dominio_acoplado: normalizeDominio(
                        documento.datos.dominio_acoplado
                    ),
                    producto: normalizeUpper(documento.datos.producto),
                    campania: normalizeDigits(documento.datos.campania),
                    numero_cpe: normalizeUpper(documento.datos.numero_cpe),
                    ctg: normalizeDigits(documento.datos.ctg),
                    estado: normalizeUpper(documento.datos.estado)
                }
            };
    }
}

type Cedula = Extract<DocumentoValido, { tipo: "cedula_verde" }>;

function fillMissing(target: CedulaVerdeDatos, source: CedulaVerdeDatos) {
    const merged = { ...target };
    for (const key of Object.keys(source) as Array<keyof CedulaVerdeDatos>) {
        if (key === "sin_vencimiento") {
            merged.sin_vencimiento = target.sin_vencimiento || source.sin_vencimiento;
            continue;
        }
        if (merged[key] === null && source[key] !== null) {
            (merged as Record<string, unknown>)[key] = source[key];
        }
    }
    return merged;
}

// Si el modelo devolvió el dorso (titular, sin dominio) como otra cédula y hay
// un único frente, se fusionan: el frente es la cédula y el dorso la completa.
function mergeCedulaSides(documentos: DocumentoValido[]): DocumentoValido[] {
    const cedulas = documentos.filter(
        (doc): doc is Cedula => doc.tipo === "cedula_verde"
    );
    const frentes = cedulas.filter((doc) => doc.datos.dominio !== null);
    const dorsos = cedulas.filter((doc) => doc.datos.dominio === null);
    if (frentes.length !== 1 || dorsos.length === 0) return documentos;

    const [frente] = frentes;
    const merged: Cedula = dorsos.reduce(
        (acc, dorso) => ({
            ...acc,
            confianza: Math.min(acc.confianza, dorso.confianza),
            campos_ilegibles: [
                ...new Set([...acc.campos_ilegibles, ...dorso.campos_ilegibles])
            ].filter(
                (key) => acc.datos[key as keyof CedulaVerdeDatos] === null
            ),
            datos: fillMissing(acc.datos, dorso.datos)
        }),
        frente
    );

    return documentos
        .filter((doc) => !dorsos.includes(doc as Cedula))
        .map((doc) => (doc === frente ? merged : doc));
}

function expiryOf(documento: DocumentoValido) {
    if (documento.tipo === "cedula_verde") {
        return {
            date: documento.datos.vencimiento,
            never: documento.datos.sin_vencimiento
        };
    }
    if (documento.tipo === "cupo") {
        return { date: null, never: false };
    }
    return { date: documento.datos.fecha_vencimiento, never: false };
}

function isExpired(documento: DocumentoValido, today: string): boolean | null {
    const { date, never } = expiryOf(documento);
    if (never) return false;
    if (!date) return null;
    return date < today;
}

function withValidFields(documento: DocumentoValido, pageCount: number) {
    return {
        ...documento,
        pagina: Math.min(Math.max(documento.pagina, 1), pageCount),
        campos_ilegibles: documento.campos_ilegibles.filter(
            (key) => key in documento.datos
        )
    };
}

// Si falta un campo que el documento suele traer, lo marcamos como no leído.
// La confianza baja cuando falta un crítico o varios campos esperados: así la
// validación manda el documento a revisión en vez de dejarlo en verde.
function withReviewSignal(documento: DocumentoValido): DocumentoValido {
    const datos = documento.datos as Record<string, unknown>;
    const missing = (fields: string[]) =>
        fields.filter((field) => {
            const value = datos[field];
            if (Array.isArray(value)) return value.length === 0;
            return (
                value === null || value === undefined || value === ""
            );
        });

    const missingCritical = missing(criticalFields[documento.tipo] ?? []);
    const missingExpected = missing(expectedFields[documento.tipo] ?? []);
    const noLeidos = [...new Set([...missingCritical, ...missingExpected])];

    if (noLeidos.length === 0) return documento;

    const lowerConfidence =
        missingCritical.length > 0 || missingExpected.length >= 2;

    return {
        ...documento,
        confianza: lowerConfidence
            ? Math.min(documento.confianza, 0.79)
            : documento.confianza,
        campos_ilegibles: [
            ...new Set([...documento.campos_ilegibles, ...noLeidos])
        ]
    };
}

/**
 * Pasa la extracción cruda al resultado de Sorgo. `today` (YYYY-MM-DD, hora
 * Argentina) define qué está vencido.
 */
export function buildOcrResult(
    extraccion: Extraccion,
    { pageCount, today }: { pageCount: number; today: string }
): OcrResult {
    const validos = extraccion.documentos.filter(
        (doc): doc is DocumentoValido => doc.tipo !== "otro"
    );

    const documentos: OcrDocument[] = mergeCedulaSides(
        validos.map(normalizeDocumento)
    )
        .map((doc) => withValidFields(doc, pageCount))
        .map(withReviewSignal)
        .map((doc) => ({ ...doc, vencido: isExpired(doc, today) }));

    return {
        documentos,
        no_detectados: documentTypes.filter(
            (tipo) => !documentos.some((doc) => doc.tipo === tipo)
        )
    };
}
