import { z } from "zod";

// Contrato de extracción. Los nombres son los de Wade (snake_case en
// castellano) para poder reutilizar su prompt, su normalización y sus
// ejemplos sin traducir el contrato.
/* eslint-disable @typescript-eslint/naming-convention */

export const documentTypes = [
    "dni",
    "licencia",
    "seguro",
    "cedula_verde",
    "vtv",
    "cpe",
    "cupo"
] as const;

export type DocumentType = (typeof documentTypes)[number];

// El modelo a veces devuelve "" o un número donde esperamos texto. Se
// normaliza antes de validar y, si el campo falta, queda en null.
const text = z.preprocess(
    (value) => {
        if (typeof value === "number") return String(value);
        if (typeof value === "string") {
            const trimmed = value.trim();
            if (
                trimmed === "" ||
                /^(null|undefined|n\/?a|sin dato)$/i.test(trimmed)
            ) {
                return null;
            }
        }
        return value;
    },
    z.string().trim().nullable().default(null)
);

const polizas = z.preprocess(
    (value) => (value === null || value === undefined ? [] : value),
    z.array(z.string().trim().min(1)).default([])
);

const bool = z.preprocess(
    (value) => {
        if (typeof value === "string") {
            if (/^(si|sí|true|1)$/i.test(value.trim())) return true;
            if (/^(no|false|0)$/i.test(value.trim())) return false;
        }
        return value;
    },
    z.boolean().default(false)
);

const documentoBase = {
    pagina: z.number().int().min(1),
    confianza: z.number().min(0).max(1),
    campos_ilegibles: z.array(z.string()).default([])
};

const licenciaDatos = z.object({
    numero_licencia: text,
    nombre: text,
    apellido: text,
    direccion: text,
    fecha_vencimiento: text,
    localidad: text,
    clase: text,
    fecha_nacimiento: text,
    fecha_otorgamiento: text
});

const seguroDatos = z.object({
    dominio: text,
    polizas,
    fecha_vencimiento: text,
    compania: text,
    asegurado: text,
    fecha_inicio: text,
    marca: text,
    modelo: text,
    motor: text,
    chasis: text
});

const cedulaVerdeDatos = z.object({
    numero_cedula: text,
    dominio: text,
    marca: text,
    modelo: text,
    tipo: text,
    uso: text,
    chasis: text,
    motor: text,
    vencimiento: text,
    sin_vencimiento: bool,
    condicion: text,
    titular: text,
    documento_titular: text
});

const dniDatos = z.object({
    numero_dni: text,
    apellido: text,
    nombre: text,
    sexo: text,
    nacionalidad: text,
    ejemplar: text,
    fecha_nacimiento: text,
    fecha_emision: text,
    fecha_vencimiento: text,
    tramite_numero: text,
    of_identificacion: text
});

const vtvDatos = z.object({
    dominio: text,
    chasis: text,
    numero_certificado: text,
    fecha_inspeccion: text,
    fecha_vencimiento: text,
    planta: text,
    tipo_vehiculo: text,
    resultado: text
});

const cpeDatos = z.object({
    numero_cpe: text,
    ctg: text,
    fecha_emision: text,
    fecha_vencimiento: text,
    titular_carta_de_porte: text,
    remitente_comercial_productor: text,
    destinatario: text,
    destino: text,
    planta_codigo: text,
    planta_direccion: text,
    localidad_destino: text,
    provincia_destino: text,
    empresa_transportista: text,
    cuit_transportista: text,
    chofer: text,
    cuit_chofer: text,
    dominio_chasis: text,
    dominio_acoplado: text,
    grano_especie: text,
    tipo_grano: text,
    campania: text,
    peso_bruto_kg: text,
    peso_tara_kg: text,
    peso_neto_kg: text,
    procedencia_localidad: text,
    procedencia_provincia: text,
    renspa: text,
    fecha_partida: text,
    km_a_recorrer: text,
    tarifa: text,
    numero_turno: text,
    fecha_arribo: text,
    fecha_descarga: text,
    contingencia: text,
    desactivacion: text,
    declaracion_fumigacion: text,
    estado: text
});

const cupoDatos = z.object({
    codigo: text,
    fecha: text,
    banda_horaria: text,
    planta_codigo: text,
    localidad: text,
    provincia: text,
    cuit_transportista: text,
    empresa_transportista: text,
    chofer: text,
    dni_chofer: text,
    dominio_chasis: text,
    dominio_acoplado: text,
    producto: text,
    campania: text,
    numero_cpe: text,
    ctg: text,
    fecha_vencimiento_cpe: text,
    estado: text
});

export const extraccionSchema = z.object({
    documentos: z.array(
        z.discriminatedUnion("tipo", [
            z.object({
                tipo: z.literal("dni"),
                ...documentoBase,
                datos: dniDatos
            }),
            z.object({
                tipo: z.literal("licencia"),
                ...documentoBase,
                datos: licenciaDatos
            }),
            z.object({
                tipo: z.literal("seguro"),
                ...documentoBase,
                datos: seguroDatos
            }),
            z.object({
                tipo: z.literal("cedula_verde"),
                ...documentoBase,
                datos: cedulaVerdeDatos
            }),
            z.object({
                tipo: z.literal("vtv"),
                ...documentoBase,
                datos: vtvDatos
            }),
            z.object({
                tipo: z.literal("cpe"),
                ...documentoBase,
                datos: cpeDatos
            }),
            z.object({
                tipo: z.literal("cupo"),
                ...documentoBase,
                datos: cupoDatos
            }),
            z.object({
                tipo: z.literal("otro"),
                pagina: z.number().int().min(1)
            })
        ])
    )
});

export type Extraccion = z.infer<typeof extraccionSchema>;
export type DocumentoExtraido = Extraccion["documentos"][number];
export type DocumentoValido = Exclude<DocumentoExtraido, { tipo: "otro" }>;

export type DniDatos = z.infer<typeof dniDatos>;
export type LicenciaDatos = z.infer<typeof licenciaDatos>;
export type SeguroDatos = z.infer<typeof seguroDatos>;
export type CedulaVerdeDatos = z.infer<typeof cedulaVerdeDatos>;
export type VtvDatos = z.infer<typeof vtvDatos>;
export type CpeDatos = z.infer<typeof cpeDatos>;
export type CupoDatos = z.infer<typeof cupoDatos>;

/** Documento como lo devuelve el motor: lo extraído + lo que calcula Sorgo. */
export type OcrDocument = DocumentoValido & { vencido: boolean | null };

export type OcrResult = {
    documentos: OcrDocument[];
    no_detectados: DocumentType[];
};
