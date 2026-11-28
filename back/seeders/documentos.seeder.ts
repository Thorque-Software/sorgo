import { eq } from "drizzle-orm";
import { Database } from "../src/db/client";
import {
    documentBatchesTable,
    documentBatchStatuses,
    documentsTable,
    documentosTable,
    documentoEstadoEnum,
    documentoTipoEnum,
    documentReviewStatuses,
    documentStates,
    type DocumentEntityType,
    type DocumentReviewStatus,
    type DocumentState
} from "../src/db/schema";
import { env } from "../src/env";
import { todayInArgentina } from "../src/lib/argentinaDate";
import {
    buildOcrResult,
    type DocumentType,
    type OcrResult
} from "../src/lib/ocr";
import { extraccionSchema } from "../src/lib/ocr/schema";
import { createLocalDocumentStorage } from "../src/lib/storage/local";
import {
    validateDocuments,
    type DocumentValidationContext
} from "../src/modules/documents";
import type { LogisticaSeed } from "./logistica.seeder";
import { placeholderPng } from "./placeholder";
import type { SeedUsers } from "./users.seeder";

type DocumentoTipo = (typeof documentoTipoEnum.enumValues)[number];
type DocumentoEstado = (typeof documentoEstadoEnum.enumValues)[number];

const HORA_MS = 60 * 60 * 1000;

function addDays(base: string, days: number): string {
    const date = new Date(`${base}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

type LegacyDocument = {
    tipo: DocumentoTipo;
    estado: DocumentoEstado;
    archivo: string;
    vencimiento?: string | null;
    motivoRechazo?: string | null;
    chofer?: string;
    vehiculo?: string;
    viaje?: string;
};

function legacyDocuments(today: string): LegacyDocument[] {
    return [
        // Chofer Juan Pérez
        { tipo: "dni", estado: "vigente", archivo: "seed/juan-dni.pdf", chofer: "juan" },
        {
            tipo: "licencia_conducir",
            estado: "por_vencer",
            archivo: "seed/juan-licencia.pdf",
            vencimiento: addDays(today, 20),
            chofer: "juan"
        },
        {
            tipo: "linti",
            estado: "vigente",
            archivo: "seed/juan-linti.pdf",
            vencimiento: addDays(today, 365),
            chofer: "juan"
        },
        {
            tipo: "art",
            estado: "vigente",
            archivo: "seed/juan-art.pdf",
            vencimiento: addDays(today, 180),
            chofer: "juan"
        },
        // Chofer María Gómez
        { tipo: "dni", estado: "vigente", archivo: "seed/maria-dni.pdf", chofer: "maria" },
        {
            tipo: "licencia_conducir",
            estado: "vigente",
            archivo: "seed/maria-licencia.pdf",
            vencimiento: addDays(today, 300),
            chofer: "maria"
        },
        {
            tipo: "linti",
            estado: "por_vencer",
            archivo: "seed/maria-linti.pdf",
            vencimiento: addDays(today, 25),
            chofer: "maria"
        },
        {
            tipo: "art",
            estado: "vigente",
            archivo: "seed/maria-art.pdf",
            vencimiento: addDays(today, 120),
            chofer: "maria"
        },
        // Chofer Carlos Ferreyra
        { tipo: "dni", estado: "vigente", archivo: "seed/carlos-dni.pdf", chofer: "carlos" },
        {
            tipo: "licencia_conducir",
            estado: "vencido",
            archivo: "seed/carlos-licencia.pdf",
            vencimiento: addDays(today, -10),
            chofer: "carlos"
        },
        {
            tipo: "linti",
            estado: "rechazado",
            archivo: "seed/carlos-linti.pdf",
            motivoRechazo: "Certificado ilegible",
            chofer: "carlos"
        },
        {
            tipo: "art",
            estado: "por_vencer",
            archivo: "seed/carlos-art.pdf",
            vencimiento: addDays(today, 15),
            chofer: "carlos"
        },
        // Vehículo AE123CD / AF456GH
        { tipo: "cedula_tractor", estado: "vigente", archivo: "seed/ae123cd-cedula.pdf", vehiculo: "sur-1" },
        { tipo: "cedula_acoplado", estado: "vigente", archivo: "seed/af456gh-cedula.pdf", vehiculo: "sur-1" },
        {
            tipo: "rto_vtv",
            estado: "por_vencer",
            archivo: "seed/ae123cd-vtv.pdf",
            vencimiento: addDays(today, 30),
            vehiculo: "sur-1"
        },
        {
            tipo: "seguro_automotor",
            estado: "vigente",
            archivo: "seed/ae123cd-seguro.pdf",
            vencimiento: addDays(today, 180),
            vehiculo: "sur-1"
        },
        // Vehículo AB123CD / AC456DE
        { tipo: "cedula_tractor", estado: "vigente", archivo: "seed/ab123cd-cedula.pdf", vehiculo: "sur-2" },
        { tipo: "cedula_acoplado", estado: "vigente", archivo: "seed/ac456de-cedula.pdf", vehiculo: "sur-2" },
        {
            tipo: "rto_vtv",
            estado: "vigente",
            archivo: "seed/ab123cd-vtv.pdf",
            vencimiento: addDays(today, 300),
            vehiculo: "sur-2"
        },
        {
            tipo: "seguro_automotor",
            estado: "vigente",
            archivo: "seed/ab123cd-seguro.pdf",
            vencimiento: addDays(today, 90),
            vehiculo: "sur-2"
        },
        // Vehículo AA777BB / AD888CC
        { tipo: "cedula_tractor", estado: "vigente", archivo: "seed/aa777bb-cedula.pdf", vehiculo: "pampa-1" },
        { tipo: "cedula_acoplado", estado: "vigente", archivo: "seed/ad888cc-cedula.pdf", vehiculo: "pampa-1" },
        {
            tipo: "rto_vtv",
            estado: "vencido",
            archivo: "seed/aa777bb-vtv.pdf",
            vencimiento: addDays(today, -15),
            vehiculo: "pampa-1"
        },
        {
            tipo: "seguro_automotor",
            estado: "por_vencer",
            archivo: "seed/aa777bb-seguro.pdf",
            vencimiento: addDays(today, 20),
            vehiculo: "pampa-1"
        },
        // Viajes
        {
            tipo: "cpe",
            estado: "vigente",
            archivo: "seed/juan-1-cpe.pdf",
            vencimiento: addDays(today, 2),
            viaje: "juan-1"
        },
        {
            tipo: "ruta",
            estado: "pendiente",
            archivo: "seed/juan-1-ruta.pdf",
            viaje: "juan-1"
        },
        {
            tipo: "cpe",
            estado: "vigente",
            archivo: "seed/juan-2-cpe.pdf",
            vencimiento: addDays(today, 2),
            viaje: "juan-2"
        },
        {
            tipo: "ruta",
            estado: "pendiente",
            archivo: "seed/juan-2-ruta.pdf",
            viaje: "juan-2"
        },
        {
            tipo: "cpe",
            estado: "vigente",
            archivo: "seed/maria-1-cpe.pdf",
            vencimiento: addDays(today, 3),
            viaje: "maria-1"
        },
        {
            tipo: "ruta",
            estado: "pendiente",
            archivo: "seed/maria-1-ruta.pdf",
            viaje: "maria-1"
        },
        {
            tipo: "cpe",
            estado: "vigente",
            archivo: "seed/carlos-1-cpe.pdf",
            vencimiento: addDays(today, 3),
            viaje: "carlos-1"
        },
        {
            tipo: "ruta",
            estado: "pendiente",
            archivo: "seed/carlos-1-ruta.pdf",
            viaje: "carlos-1"
        },
        {
            tipo: "cpe",
            estado: "rechazado",
            archivo: "seed/maria-4-cpe.pdf",
            motivoRechazo: "Viaje cancelado",
            viaje: "maria-4"
        },
        {
            tipo: "cpe",
            estado: "vencido",
            archivo: "seed/carlos-2-cpe.pdf",
            vencimiento: addDays(today, -1),
            viaje: "carlos-2"
        }
    ];
}

type DriverProfile = {
    nombre: string;
    apellido: string;
    dni: string;
    cuit: string;
    licencia: string;
    clase: string;
    nacimiento: string;
    sexo: string;
    direccion: string;
    localidad: string;
};

type VehicleProfile = {
    dominio: string;
    acoplado: string;
    chasis: string;
    acopladoChasis: string;
    motor: string;
    marca: string;
    modelo: string;
    poliza: string;
    certificado: string;
    aseguradora: string;
    numeroCedula: string;
    numeroCedulaAcoplado: string;
    vtvNumero: string;
};

type CarrierProfile = {
    razonSocial: string;
    cuit: string;
};

type TripProfile = {
    cpe: string;
    ctg: string;
    turno: string;
    planta: string;
    campania: string;
    especie: string;
    pesoBruto: string;
    pesoTara: string;
    pesoNeto: string;
    origen: string;
    destino: string;
    localidad: string;
    provincia: string;
    renspa: string;
};

type LegajoProfile = {
    driver: DriverProfile;
    vehicle: VehicleProfile;
    carrier: CarrierProfile;
    trip: TripProfile;
};

type DateOffsets = {
    licencia: number;
    seguro: number;
    vtv: number;
    cpe: number;
};

const PROFILES: Record<string, LegajoProfile> = {
    juan: {
        driver: {
            nombre: "Juan",
            apellido: "Pérez",
            dni: "30123456",
            cuit: "20301234563",
            licencia: "30123456",
            clase: "E1",
            nacimiento: "1985-03-12",
            sexo: "M",
            direccion: "BV. OROÑO 1234",
            localidad: "ROSARIO, SANTA FE"
        },
        vehicle: {
            dominio: "AE123CD",
            acoplado: "AF456GH",
            chasis: "9BSR4X20001234567",
            acopladoChasis: "9BSR4X20007654321",
            motor: "DC13-123456",
            marca: "SCANIA",
            modelo: "R450 A6X2",
            poliza: "123456789",
            certificado: "CERT-2026-001",
            aseguradora: "ASEGURADORA DEMO S.A.",
            numeroCedula: "AYP85863",
            numeroCedulaAcoplado: "AYP85864",
            vtvNumero: "VTV-987654"
        },
        carrier: {
            razonSocial: "Transportes del Sur SRL",
            cuit: "30712345671"
        },
        trip: {
            cpe: "00000-00009999",
            ctg: "10198765432",
            turno: "NM32009999",
            planta: "20573",
            campania: "2526",
            especie: "SOJA",
            pesoBruto: "45000",
            pesoTara: "15000",
            pesoNeto: "30000",
            origen: "PÉREZ",
            destino: "SILO GRAN ROSARIO · 20573",
            localidad: "PÉREZ",
            provincia: "SANTA FE",
            renspa: "1234567890"
        }
    },
    maria: {
        driver: {
            nombre: "María",
            apellido: "Gómez",
            dni: "27888999",
            cuit: "27278889993",
            licencia: "27888999",
            clase: "E1",
            nacimiento: "1988-07-21",
            sexo: "F",
            direccion: "AV. SAN MARTÍN 1450",
            localidad: "ROSARIO, SANTA FE"
        },
        vehicle: {
            dominio: "AA777BB",
            acoplado: "AD888CC",
            chasis: "9BSR4X20001111222",
            acopladoChasis: "9BSR4X20003333444",
            motor: "DC13-654321",
            marca: "VOLVO",
            modelo: "FH 540",
            poliza: "987654321",
            certificado: "CERT-2026-002",
            aseguradora: "LA SEGUNDA S.A.",
            numeroCedula: "AYP85865",
            numeroCedulaAcoplado: "AYP85866",
            vtvNumero: "VTV-987655"
        },
        carrier: {
            razonSocial: "Logística La Pampa S.A.",
            cuit: "30765432109"
        },
        trip: {
            cpe: "00000-00010001",
            ctg: "10222223333",
            turno: "LP44001111",
            planta: "20573",
            campania: "2526",
            especie: "MAÍZ",
            pesoBruto: "42000",
            pesoTara: "14000",
            pesoNeto: "28000",
            origen: "CASILDA",
            destino: "PUERTO SAN MARTÍN · 20573",
            localidad: "PUERTO GENERAL SAN MARTÍN",
            provincia: "SANTA FE",
            renspa: "2233445566"
        }
    },
    carlos: {
        driver: {
            nombre: "Carlos",
            apellido: "Ferreyra",
            dni: "33444555",
            cuit: "20334445551",
            licencia: "33444555",
            clase: "E1",
            nacimiento: "1990-11-05",
            sexo: "M",
            direccion: "RUTA 33 KM 12",
            localidad: "PÉREZ, SANTA FE"
        },
        vehicle: {
            dominio: "AB123CD",
            acoplado: "AC456DE",
            chasis: "9BSR4X20005555666",
            acopladoChasis: "9BSR4X20007777888",
            motor: "DC13-999999",
            marca: "SCANIA",
            modelo: "R500",
            poliza: "555666777",
            certificado: "CERT-2026-003",
            aseguradora: "ASEGURADORA DEMO S.A.",
            numeroCedula: "AYP85867",
            numeroCedulaAcoplado: "AYP85868",
            vtvNumero: "VTV-987656"
        },
        carrier: {
            razonSocial: "Transportes del Sur SRL",
            cuit: "30712345671"
        },
        trip: {
            cpe: "00000-00010002",
            ctg: "10255556666",
            turno: "NM55002222",
            planta: "20573",
            campania: "2526",
            especie: "TRIGO",
            pesoBruto: "46000",
            pesoTara: "16000",
            pesoNeto: "30000",
            origen: "RAFAELA",
            destino: "TERMINAL TIMBÚES · 20573",
            localidad: "TIMBÚES",
            provincia: "SANTA FE",
            renspa: "3344556677"
        }
    }
};

type RawDocument = {
    key: string;
    file: string;
    doc: Record<string, unknown>;
};

function legajoDocuments(
    profile: LegajoProfile,
    today: string,
    offsets: DateOffsets,
    confidence: Partial<Record<DocumentType, number>> = {}
): RawDocument[] {
    const { driver, vehicle, carrier, trip } = profile;
    const confianza = (tipo: DocumentType) => confidence[tipo] ?? 0.94;
    const nombreCompleto = `${driver.apellido}, ${driver.nombre}`.toUpperCase();
    const licenciaVencimiento = addDays(today, offsets.licencia);
    const seguroVencimiento = addDays(today, offsets.seguro);
    const vtvVencimiento = addDays(today, offsets.vtv);
    const cpeVencimiento = addDays(today, offsets.cpe);

    return [
        {
            key: "dni",
            file: "dni.png",
            doc: {
                tipo: "dni",
                confianza: confianza("dni"),
                campos_ilegibles: [],
                datos: {
                    numero_dni: driver.dni,
                    apellido: driver.apellido.toUpperCase(),
                    nombre: driver.nombre.toUpperCase(),
                    sexo: driver.sexo,
                    nacionalidad: "ARGENTINA",
                    ejemplar: "A",
                    fecha_nacimiento: driver.nacimiento,
                    fecha_emision: addDays(today, -730),
                    fecha_vencimiento: addDays(today, 1460),
                    tramite_numero: "00570060060",
                    of_identificacion: "0070"
                }
            }
        },
        {
            key: "licencia",
            file: "licencia.png",
            doc: {
                tipo: "licencia",
                confianza: confianza("licencia"),
                campos_ilegibles: [],
                datos: {
                    numero_licencia: driver.licencia,
                    nombre: driver.nombre.toUpperCase(),
                    apellido: driver.apellido.toUpperCase(),
                    direccion: driver.direccion,
                    localidad: driver.localidad,
                    clase: driver.clase,
                    fecha_nacimiento: driver.nacimiento,
                    fecha_otorgamiento: addDays(today, -365),
                    fecha_vencimiento: licenciaVencimiento
                }
            }
        },
        {
            key: "cedula-tractor",
            file: "cedula-tractor.png",
            doc: {
                tipo: "cedula_verde",
                confianza: confianza("cedula_verde"),
                campos_ilegibles: [],
                datos: {
                    numero_cedula: vehicle.numeroCedula,
                    dominio: vehicle.dominio,
                    marca: vehicle.marca,
                    modelo: vehicle.modelo,
                    tipo: "CAMIÓN",
                    uso: "CARGA",
                    chasis: vehicle.chasis,
                    motor: vehicle.motor,
                    vencimiento: null,
                    sin_vencimiento: true,
                    condicion: "ORIGINAL",
                    titular: carrier.razonSocial,
                    documento_titular: carrier.cuit
                }
            }
        },
        {
            key: "cedula-acoplado",
            file: "cedula-acoplado.png",
            doc: {
                tipo: "cedula_verde",
                confianza: confianza("cedula_verde"),
                campos_ilegibles: [],
                datos: {
                    numero_cedula: vehicle.numeroCedulaAcoplado,
                    dominio: vehicle.acoplado,
                    marca: vehicle.marca,
                    modelo: "ACOPLADO",
                    tipo: "ACOPLADO",
                    uso: "CARGA",
                    chasis: vehicle.acopladoChasis,
                    motor: null,
                    vencimiento: null,
                    sin_vencimiento: true,
                    condicion: "ORIGINAL",
                    titular: carrier.razonSocial,
                    documento_titular: carrier.cuit
                }
            }
        },
        {
            key: "seguro",
            file: "seguro.png",
            doc: {
                tipo: "seguro",
                confianza: confianza("seguro"),
                campos_ilegibles: [],
                datos: {
                    dominio: vehicle.dominio,
                    polizas: [vehicle.poliza, vehicle.certificado],
                    fecha_inicio: addDays(today, -30),
                    fecha_vencimiento: seguroVencimiento,
                    compania: vehicle.aseguradora,
                    asegurado: carrier.razonSocial,
                    marca: vehicle.marca,
                    modelo: vehicle.modelo,
                    motor: vehicle.motor,
                    chasis: vehicle.chasis
                }
            }
        },
        {
            key: "vtv",
            file: "vtv.png",
            doc: {
                tipo: "vtv",
                confianza: confianza("vtv"),
                campos_ilegibles: [],
                datos: {
                    dominio: vehicle.dominio,
                    chasis: vehicle.chasis,
                    numero_certificado: vehicle.vtvNumero,
                    fecha_inspeccion: addDays(today, -365),
                    fecha_vencimiento: vtvVencimiento,
                    planta: "VTV DEMO ROSARIO",
                    tipo_vehiculo: "CAMIÓN / ACOPLADO",
                    resultado: "APROBADO"
                }
            }
        },
        {
            key: "cpe",
            file: "cpe.png",
            doc: {
                tipo: "cpe",
                confianza: confianza("cpe"),
                campos_ilegibles: [],
                datos: {
                    numero_cpe: trip.cpe,
                    ctg: trip.ctg,
                    fecha_emision: today,
                    fecha_vencimiento: cpeVencimiento,
                    titular_carta_de_porte: carrier.razonSocial,
                    remitente_comercial_productor: "PRODUCTOR DEMO",
                    destinatario: "SILO GRAN ROSARIO S.A.",
                    destino: trip.destino,
                    planta_codigo: trip.planta,
                    planta_direccion: "RUTA N° 21, KM 277",
                    localidad_destino: trip.localidad,
                    provincia_destino: trip.provincia,
                    empresa_transportista: carrier.razonSocial,
                    cuit_transportista: carrier.cuit,
                    chofer: nombreCompleto,
                    cuit_chofer: driver.cuit,
                    dominio_chasis: vehicle.dominio,
                    dominio_acoplado: vehicle.acoplado,
                    grano_especie: trip.especie,
                    tipo_grano: trip.especie,
                    campania: trip.campania,
                    peso_bruto_kg: trip.pesoBruto,
                    peso_tara_kg: trip.pesoTara,
                    peso_neto_kg: trip.pesoNeto,
                    procedencia_localidad: trip.origen,
                    procedencia_provincia: trip.provincia,
                    renspa: trip.renspa,
                    fecha_partida: today,
                    km_a_recorrer: "95",
                    tarifa: "50.000",
                    numero_turno: trip.turno,
                    fecha_arribo: null,
                    fecha_descarga: null,
                    contingencia: null,
                    desactivacion: null,
                    declaracion_fumigacion: "NO",
                    estado: "ACTIVA"
                }
            }
        },
        {
            key: "cupo",
            file: "cupo.png",
            doc: {
                tipo: "cupo",
                confianza: confianza("cupo"),
                campos_ilegibles: [],
                datos: {
                    codigo: trip.turno,
                    fecha: today,
                    banda_horaria: "16:00 - 16:30",
                    planta_codigo: trip.planta,
                    localidad: trip.localidad,
                    provincia: trip.provincia,
                    cuit_transportista: carrier.cuit,
                    empresa_transportista: carrier.razonSocial,
                    chofer: nombreCompleto,
                    dni_chofer: driver.dni,
                    dominio_chasis: vehicle.dominio,
                    dominio_acoplado: vehicle.acoplado,
                    producto: trip.especie,
                    campania: trip.campania,
                    numero_cpe: trip.cpe,
                    ctg: trip.ctg,
                    fecha_vencimiento_cpe: cpeVencimiento,
                    estado: "ASIGNADO"
                }
            }
        }
    ];
}

function contextOf(profile: LegajoProfile, today: string): DocumentValidationContext {
    const { driver, vehicle, carrier, trip } = profile;
    return {
        fechaViaje: today,
        driver: {
            nombre: driver.nombre.toUpperCase(),
            apellido: driver.apellido.toUpperCase(),
            dni: driver.dni,
            cuit: driver.cuit,
            licenciaNumero: driver.licencia
        },
        vehicle: {
            dominio: vehicle.dominio,
            dominioAcoplado: vehicle.acoplado,
            tipo: "articulado",
            chasis: vehicle.chasis,
            requiereCedulaAcoplado: true
        },
        trip: {
            plantaCodigo: trip.planta,
            numeroTurno: trip.turno,
            campania: trip.campania,
            especie: trip.especie,
            pesoBrutoKg: Number(trip.pesoBruto),
            pesoTaraKg: Number(trip.pesoTara),
            pesoNetoKg: Number(trip.pesoNeto)
        },
        carrier: {
            nombre: carrier.razonSocial,
            cuit: carrier.cuit
        }
    };
}

type BatchInput = {
    publicId: string;
    uploadedBy: string;
    entityType: DocumentEntityType;
    entityId: number | null;
    referencia: string;
    files: string[];
    raw: ReturnType<typeof extraccionSchema.parse> | null;
    status: "done" | "failed";
    error?: string | null;
    reviewStatus: DocumentReviewStatus;
    reviewReason?: string | null;
    docStates?: Partial<Record<DocumentType, DocumentState>>;
    reviewedBy?: string | null;
    context: DocumentValidationContext | null;
    hoursAgo: number;
};

function batchDocuments(
    result: OcrResult,
    input: BatchInput,
    reviewedBy: number | null,
    reviewedAt: Date | null
) {
    return result.documentos.map((doc) => {
        const estado =
            input.docStates?.[doc.tipo] ??
            (input.reviewStatus === "aprobado"
                ? documentStates.aprobado
                : documentStates.detectado);
        const reviewed =
            estado === documentStates.aprobado ||
            estado === documentStates.rechazado;

        return {
            tipo: doc.tipo,
            pagina: doc.pagina,
            confianza: doc.confianza,
            camposIlegibles: doc.campos_ilegibles,
            datos: doc.datos,
            vencido: doc.vencido,
            estado,
            revisadoPor: reviewed ? reviewedBy : null,
            revisadoAt: reviewed ? reviewedAt : null,
            reviewReason:
                estado === documentStates.rechazado ? input.reviewReason ?? null : null
        };
    });
}

async function createBatch(
    db: Database,
    storage: ReturnType<typeof createLocalDocumentStorage>,
    users: SeedUsers,
    today: string,
    input: BatchInput
): Promise<void> {
    // Las cargas del seed tienen un publicId fijo: si ya existen se
    // reemplazan para refrescar fechas, validación y documentos sin duplicar.
    const [existing] = await db
        .select({ id: documentBatchesTable.id })
        .from(documentBatchesTable)
        .where(eq(documentBatchesTable.publicId, input.publicId))
        .limit(1);

    if (existing) {
        await db
            .delete(documentBatchesTable)
            .where(eq(documentBatchesTable.id, existing.id));
    }

    const createdAt = new Date(Date.now() - input.hoursAgo * HORA_MS);
    const processedAt = new Date(createdAt.getTime() + 2 * 60 * 1000);
    const png = placeholderPng();
    const stored = await storage.saveBatch(
        input.publicId,
        input.files.map((name) => ({
            name,
            mimeType: "image/png",
            ext: "png",
            buffer: png
        }))
    );

    let ocrResult: OcrResult | null = null;
    if (input.raw !== null) {
        ocrResult = buildOcrResult(input.raw, {
            pageCount: input.files.length,
            today
        });
    }

    let validation: ReturnType<typeof validateDocuments> | null = null;
    if (ocrResult && input.context) {
        validation = validateDocuments({
            result: ocrResult,
            context: input.context,
            referenceDate: today
        });
    }

    const reviewedBy = input.reviewedBy
        ? users[input.reviewedBy].id
        : null;
    const reviewedAt = reviewedBy ? processedAt : null;
    const tokens = input.files.length * 1800;
    const status =
        input.status === "failed"
            ? documentBatchStatuses.failed
            : documentBatchStatuses.done;

    let usage: {
        inputTokens: number;
        outputTokens: number;
        totalTokens: number;
    } | null = null;
    if (input.status !== "failed") {
        usage = {
            inputTokens: tokens,
            outputTokens: 900,
            totalTokens: tokens + 900
        };
    }

    const [batch] = await db
        .insert(documentBatchesTable)
        .values({
            publicId: input.publicId,
            uploadedBy: users[input.uploadedBy].id,
            entityType: input.entityType,
            entityId: input.entityId,
            referencia: input.referencia,
            status,
            fileCount: stored.length,
            pageCount: stored.length,
            files: stored,
            rawResult: input.raw,
            ocrResult,
            validation,
            usage,
            reviewStatus: input.reviewStatus,
            reviewedBy,
            reviewedAt,
            reviewReason: input.reviewReason ?? null,
            error: input.error ?? null,
            processedAt,
            createdAt,
            updatedAt: processedAt
        })
        .returning({ id: documentBatchesTable.id });

    if (!ocrResult || ocrResult.documentos.length === 0) return;

    await db
        .insert(documentsTable)
        .values(
            batchDocuments(ocrResult, input, reviewedBy, reviewedAt).map(
                (doc) => ({ ...doc, batchId: batch.id })
            )
        );
}

export async function seedDocumentos(
    db: Database,
    users: SeedUsers,
    logistica: LogisticaSeed
): Promise<void> {
    const today = todayInArgentina();
    const storage = createLocalDocumentStorage({ baseDir: env.DOCUMENTS_DIR });

    for (const doc of legacyDocuments(today)) {
        const row = {
            tipo: doc.tipo,
            estado: doc.estado,
            archivo: doc.archivo,
            vencimiento: doc.vencimiento ?? null,
            motivoRechazo: doc.motivoRechazo ?? null,
            chofer: doc.chofer ? logistica.choferes[doc.chofer] : null,
            vehiculo: doc.vehiculo ? logistica.vehiculos[doc.vehiculo] : null,
            viaje: doc.viaje ? logistica.viajes[doc.viaje] : null
        };

        const [existing] = await db
            .select({ id: documentosTable.id })
            .from(documentosTable)
            .where(eq(documentosTable.archivo, doc.archivo))
            .limit(1);

        if (existing) {
            await db
                .update(documentosTable)
                .set(row)
                .where(eq(documentosTable.id, existing.id));
            continue;
        }

        await db.insert(documentosTable).values(row);
    }

    const green = legajoDocuments(PROFILES.juan, today, {
        licencia: 365,
        seguro: 180,
        vtv: 365,
        cpe: 2
    });
    await createBatch(db, storage, users, today, {
        publicId: "seed_legajo_juan",
        uploadedBy: "usuario_uno",
        // Ligado a la ficha de Juan: es el legajo en regla que le habilita
        // turno en el silo cuando sale con su viaje.
        entityType: "driver",
        entityId: logistica.choferes.juan,
        referencia: "Legajo completo · Juan Pérez · AE123CD",
        files: green.map((doc) => doc.file),
        raw: extraccionSchema.parse({
            documentos: green.map((doc, index) => ({
                ...doc.doc,
                pagina: index + 1
            }))
        }),
        status: "done",
        reviewStatus: documentReviewStatuses.aprobado,
        reviewedBy: "admin_sorgo",
        context: contextOf(PROFILES.juan, today),
        hoursAgo: 2
    });

    const yellow = legajoDocuments(
        PROFILES.maria,
        today,
        { licencia: 300, seguro: 30, vtv: 300, cpe: 3 },
        { seguro: 0.75 }
    );
    await createBatch(db, storage, users, today, {
        publicId: "seed_driver_maria",
        uploadedBy: "usuario_dos",
        entityType: "driver",
        entityId: logistica.choferes.maria,
        referencia: "Legajo de María Gómez · seguro con lectura baja",
        files: yellow.map((doc) => doc.file),
        raw: extraccionSchema.parse({
            documentos: yellow.map((doc, index) => ({
                ...doc.doc,
                pagina: index + 1
            }))
        }),
        status: "done",
        reviewStatus: documentReviewStatuses.pendiente,
        docStates: { seguro: documentStates.observado },
        context: contextOf(PROFILES.maria, today),
        hoursAgo: 8
    });

    const red = legajoDocuments(PROFILES.carlos, today, {
        licencia: 200,
        seguro: 120,
        vtv: 200,
        cpe: -1
    });
    await createBatch(db, storage, users, today, {
        publicId: "seed_trip_carlos",
        entityType: "trip",
        entityId: logistica.viajes["carlos-1"],
        uploadedBy: "usuario_uno",
        referencia: "CPE vencida · Carlos Ferreyra · AB123CD",
        files: red.map((doc) => doc.file),
        raw: extraccionSchema.parse({
            documentos: red.map((doc, index) => ({
                ...doc.doc,
                pagina: index + 1
            }))
        }),
        status: "done",
        reviewStatus: documentReviewStatuses.rechazado,
        reviewReason: "CPE vencida: no habilita el viaje.",
        docStates: { cpe: documentStates.rechazado },
        reviewedBy: "admin_sorgo",
        context: contextOf(PROFILES.carlos, today),
        hoursAgo: 24
    });

    const incomplete = legajoDocuments(PROFILES.carlos, today, {
        licencia: 200,
        seguro: 120,
        vtv: 200,
        cpe: 2
    }).filter((doc) => doc.key === "cedula-tractor");
    await createBatch(db, storage, users, today, {
        publicId: "seed_vehicle_sur2",
        uploadedBy: "usuario_uno",
        entityType: "vehicle",
        entityId: logistica.vehiculos["sur-2"],
        referencia: "Solo cédula del tractor · AB123CD",
        files: incomplete.map((doc) => doc.file),
        raw: extraccionSchema.parse({
            documentos: incomplete.map((doc, index) => ({
                ...doc.doc,
                pagina: index + 1
            }))
        }),
        status: "done",
        reviewStatus: documentReviewStatuses.pendiente,
        context: contextOf(PROFILES.carlos, today),
        hoursAgo: 30
    });

    await createBatch(db, storage, users, today, {
        publicId: "seed_carrier_sur",
        uploadedBy: "usuario_uno",
        entityType: "carrier",
        entityId: logistica.transportes.sur,
        referencia: "Constancia de AFIP · Transportes del Sur SRL",
        files: ["constancia-afip.png"],
        raw: extraccionSchema.parse({
            documentos: [{ tipo: "otro", pagina: 1 }]
        }),
        status: "done",
        reviewStatus: documentReviewStatuses.pendiente,
        context: null,
        hoursAgo: 48
    });

    await createBatch(db, storage, users, today, {
        publicId: "seed_failed_pampa",
        uploadedBy: "usuario_dos",
        entityType: "carrier",
        entityId: logistica.transportes.pampa,
        referencia: "Legajo dañado · Logística La Pampa S.A.",
        files: ["legajo.png"],
        raw: null,
        status: "failed",
        error: "No se pudo procesar la imagen: el archivo llegó dañado.",
        reviewStatus: documentReviewStatuses.pendiente,
        context: null,
        hoursAgo: 72
    });
}
