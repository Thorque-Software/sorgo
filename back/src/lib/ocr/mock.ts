/* eslint-disable @typescript-eslint/naming-convention -- campos del contrato de OCR. */
import type { OcrReader } from "./reader";
import type {
    DocumentType,
    DocumentoValido
} from "./schema";

const fixtures: Record<DocumentType, DocumentoValido> = {
    dni: {
        tipo: "dni",
        pagina: 1,
        confianza: 0.96,
        campos_ilegibles: [],
        datos: {
            numero_dni: "30.123.456",
            apellido: "PÉREZ",
            nombre: "JUAN CARLOS",
            sexo: "M",
            nacionalidad: "ARGENTINA",
            ejemplar: "A",
            fecha_nacimiento: "1985-03-12",
            fecha_emision: "2025-01-01",
            fecha_vencimiento: "2030-08-31",
            tramite_numero: "0000000000",
            of_identificacion: "ROSARIO"
        }
    },
    licencia: {
        tipo: "licencia",
        pagina: 1,
        confianza: 0.96,
        campos_ilegibles: [],
        datos: {
            numero_licencia: "30123456",
            nombre: "JUAN CARLOS",
            apellido: "PÉREZ",
            direccion: "BV. OROÑO 1234",
            fecha_vencimiento: "2027-12-31",
            localidad: "ROSARIO, SANTA FE",
            clase: "E1",
            fecha_nacimiento: "1985-03-12",
            fecha_otorgamiento: "2025-01-01"
        }
    },
    seguro: {
        tipo: "seguro",
        pagina: 1,
        confianza: 0.92,
        campos_ilegibles: [],
        datos: {
            dominio: "AB 123 CD",
            polizas: ["123456789", "CERT-2026-001"],
            fecha_vencimiento: "2027-01-01",
            compania: "LA SEGUNDA",
            asegurado: "PÉREZ JUAN CARLOS",
            fecha_inicio: "2026-01-01",
            marca: "SCANIA",
            modelo: "R450",
            motor: "DC13000000",
            chasis: "9BSR4500000000000"
        }
    },
    cedula_verde: {
        tipo: "cedula_verde",
        pagina: 1,
        confianza: 0.95,
        campos_ilegibles: [],
        datos: {
            numero_cedula: "AYP85863",
            dominio: "AB123CD",
            marca: "SCANIA",
            modelo: "R450",
            tipo: "CAMION",
            uso: "CARGA",
            chasis: "9BSR4500000000000",
            motor: "DC13000000",
            vencimiento: null,
            sin_vencimiento: true,
            condicion: "ORIGINAL",
            titular: "TRANSPORTE LOS PRIMOS S.A.",
            documento_titular: "30-71234567-8"
        }
    },
    vtv: {
        tipo: "vtv",
        pagina: 1,
        confianza: 0.92,
        campos_ilegibles: [],
        datos: {
            dominio: "AB123CD",
            chasis: "9BSR4500000000000",
            numero_certificado: "VTV-987654",
            fecha_inspeccion: "2026-05-15",
            fecha_vencimiento: "2027-05-15",
            planta: "PLANTA VTV ROSARIO",
            tipo_vehiculo: "CAMION",
            resultado: "APROBADO"
        }
    },
    cpe: {
        tipo: "cpe",
        pagina: 1,
        confianza: 0.9,
        campos_ilegibles: [],
        datos: {
            numero_cpe: "00000-00009999",
            ctg: "10987654321",
            fecha_emision: "2026-11-28",
            fecha_vencimiento: "2026-11-29",
            titular_carta_de_porte: "TRANSPORTE LOS PRIMOS S.A.",
            remitente_comercial_productor: "CAMPO PÉREZ",
            destinatario: "SILO GRAN ROSARIO",
            destino: "PÉREZ, SANTA FE",
            planta_codigo: "20573",
            planta_direccion: "RUTA 33 KM 12",
            localidad_destino: "PÉREZ",
            provincia_destino: "SANTA FE",
            empresa_transportista: "TRANSPORTE LOS PRIMOS S.A.",
            cuit_transportista: "30-71234567-8",
            chofer: "PÉREZ JUAN CARLOS",
            cuit_chofer: "20-30123456-3",
            dominio_chasis: "AB 123 CD",
            dominio_acoplado: "AC 456 DE",
            grano_especie: "SOJA",
            tipo_grano: "SOJA",
            campania: "2526",
            peso_bruto_kg: "45.000",
            peso_tara_kg: "15.000",
            peso_neto_kg: "30.000",
            procedencia_localidad: "PÉREZ",
            procedencia_provincia: "SANTA FE",
            renspa: "12.345.678/0001",
            fecha_partida: "2026-11-28",
            km_a_recorrer: "15",
            tarifa: "0",
            numero_turno: "NM32009999",
            fecha_arribo: null,
            fecha_descarga: null,
            contingencia: "NO",
            desactivacion: "NO",
            declaracion_fumigacion: "NO",
            estado: "ACTIVA"
        }
    },
    cupo: {
        tipo: "cupo",
        pagina: 1,
        confianza: 0.92,
        campos_ilegibles: [],
        datos: {
            codigo: "NM32009999",
            fecha: "2026-11-28",
            banda_horaria: "16:00-16:30",
            planta_codigo: "20573",
            localidad: "PÉREZ",
            provincia: "SANTA FE",
            cuit_transportista: "30-71234567-8",
            empresa_transportista: "TRANSPORTE LOS PRIMOS S.A.",
            chofer: "PÉREZ JUAN CARLOS",
            dni_chofer: "30.123.456",
            dominio_chasis: "AB123CD",
            dominio_acoplado: "AC456DE",
            producto: "SOJA",
            campania: "2526",
            numero_cpe: "00000-00009999",
            ctg: "10987654321",
            fecha_vencimiento_cpe: "2026-11-29",
            estado: "ASIGNADO"
        }
    }
};

const aliases: Array<[DocumentType, string[]]> = [
    ["cedula_verde", ["cedula", "cédula"]],
    ["licencia", ["licencia"]],
    ["seguro", ["seguro", "poliza", "póliza"]],
    ["vtv", ["vtv", "rto"]],
    ["cpe", ["cpe", "carta"]],
    ["cupo", ["cupo", "turno", "stop"]],
    ["dni", ["dni", "documento"]]
];

function detectType(fileName: string): DocumentType | null {
    const name = fileName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

    for (const [type, words] of aliases) {
        if (words.some((word) => name.indexOf(word) !== -1)) return type;
    }
    return null;
}

/**
 * Lector determinístico para tests y demo sin API key. Si los nombres de los
 * archivos permiten inferir el tipo, devuelve sólo esos documentos; si no,
 * devuelve el legajo completo de la muestra.
 */
export function createOcrReaderMock(options?: {
    documents?: DocumentoValido[];
}): OcrReader {
    return {
        async readPages(pages) {
            const selected = pages.flatMap((page, index) => {
                const type = detectType(page.fileName);
                if (!type) return [];
                return [{ ...fixtures[type], pagina: index + 1 }];
            });

            let documentos = options?.documents;
            if (!documentos) {
                if (selected.length > 0) {
                    documentos = selected;
                } else {
                    documentos = Object.values(fixtures).map((doc, index) => ({
                        ...doc,
                        pagina: index + 1
                    }));
                }
            }

            return {
                success: true,
                usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
                data: { documentos }
            };
        }
    };
}
