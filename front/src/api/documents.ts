import { api } from "./client";

export type DocumentBatchStatus = "queue" | "processing" | "done" | "failed";

export type Semaforo = "verde" | "amarillo" | "rojo" | "en_revision";

export type ValidationCheck = {
    code: string;
    severity: "error" | "warning" | "info";
    message: string;
    field?: string | null;
    documento?: string | null;
    esperado?: string | number | null;
    obtenido?: string | number | null;
    responsable?: string;
};

export type DocumentValidationResult = {
    semaforo: Semaforo;
    apto: boolean;
    puedeEmitirQr: boolean;
    checks: ValidationCheck[];
    validadoAt: string;
    fechaReferencia: string;
};

export type DocumentoExtraido = {
    id?: number;
    tipo: string;
    pagina: number;
    confianza: number;
    camposIlegibles: string[];
    datos: Record<string, unknown>;
    vencido?: boolean | null;
    estado?: string;
};

export type DocumentBatch = {
    id: string;
    status: DocumentBatchStatus;
    entityType: string;
    entityId: number | null;
    referencia: string | null;
    fileCount: number;
    pageCount: number;
    tipoDocumentos: string[];
    vencidos: number;
    noDetectados: string[];
    semaforo: Semaforo | null;
    semaforoEfectivo: Semaforo;
    apto: boolean;
    puedeEmitirQr: boolean;
    reviewStatus: string;
    reviewedBy: number | null;
    reviewedAt: string | null;
    reviewReason: string | null;
    error: string | null;
    createdAt: string;
    processedAt: string | null;
};

export type DocumentBatchDetail = DocumentBatch & {
    validation: DocumentValidationResult | null;
    documentos: DocumentoExtraido[];
    files: Array<{ index: number; name: string; mimeType: string; size: number }>;
};

export type DocumentValidationContext = {
    fechaViaje?: string;
    driver?: {
        nombre?: string;
        apellido?: string;
        dni?: string;
        cuit?: string;
        licenciaNumero?: string;
        licenciaClase?: string;
    };
    vehicle?: {
        dominio?: string;
        dominioAcoplado?: string;
        tipo?: "rigido" | "articulado";
        chasis?: string;
        requiereCedulaAcoplado?: boolean;
    };
    trip?: {
        plantaCodigo?: string;
        numeroTurno?: string;
        campania?: string;
        especie?: string;
        pesoBrutoKg?: number;
        pesoTaraKg?: number;
        pesoNetoKg?: number;
    };
    carrier?: { nombre?: string; cuit?: string };
};

type Envelope<T> = { success: true; data: T; message?: string };

const DATOS_LOCALES = false;

const validacionLocal: DocumentValidationResult = {
    semaforo: "rojo",
    apto: false,
    puedeEmitirQr: false,
    validadoAt: "2026-11-28T15:32:00.000Z",
    fechaReferencia: "2026-11-28",
    checks: [
        {
            code: "CPE_VENCIDO",
            severity: "error",
            message: "La carta de porte está vencida respecto de la fecha del viaje.",
            documento: "cpe",
            esperado: "2026-11-28",
            obtenido: "2026-11-20"
        },
        {
            code: "DOMINIO_DISCREPANTE",
            severity: "error",
            message: "El dominio de la cédula no coincide con el declarado en la CPE.",
            documento: "cedula_verde",
            esperado: "AE123CD",
            obtenido: "AF456GH"
        },
        {
            code: "LICENCIA_PROXIMA",
            severity: "warning",
            message: "La licencia vence dentro de los próximos 30 días.",
            documento: "licencia",
            esperado: "2026-12-28",
            obtenido: "2026-12-10"
        },
        {
            code: "DNI_OK",
            severity: "info",
            message: "El DNI del chofer coincide con el legajo.",
            documento: "dni"
        }
    ]
};

const loteRojo: DocumentBatch = {
    id: "local_rojo",
    status: "done",
    entityType: "legajo",
    entityId: null,
    referencia: "Legajo local · CPE vencida",
    fileCount: 3,
    pageCount: 3,
    tipoDocumentos: ["dni", "licencia", "cpe"],
    vencidos: 1,
    noDetectados: ["cedula_verde"],
    semaforo: "rojo",
    semaforoEfectivo: "rojo",
    apto: false,
    puedeEmitirQr: false,
    reviewStatus: "pendiente",
    reviewedBy: null,
    reviewedAt: null,
    reviewReason: null,
    error: null,
    createdAt: "2026-11-28T15:30:00.000Z",
    processedAt: "2026-11-28T15:32:00.000Z"
};

const loteAmarillo: DocumentBatch = {
    id: "local_amarillo",
    status: "done",
    entityType: "legajo",
    entityId: null,
    referencia: "Legajo local · licencia por vencer",
    fileCount: 2,
    pageCount: 2,
    tipoDocumentos: ["dni", "licencia"],
    vencidos: 0,
    noDetectados: [],
    semaforo: "amarillo",
    semaforoEfectivo: "amarillo",
    apto: true,
    puedeEmitirQr: true,
    reviewStatus: "aprobado",
    reviewedBy: 4,
    reviewedAt: "2026-11-28T15:34:00.000Z",
    reviewReason: null,
    error: null,
    createdAt: "2026-11-28T15:33:00.000Z",
    processedAt: "2026-11-28T15:34:00.000Z"
};

const detalleLocal: DocumentBatchDetail = {
    ...loteRojo,
    validation: validacionLocal,
    documentos: [
        {
            tipo: "dni",
            pagina: 1,
            confianza: 0.96,
            camposIlegibles: [],
            datos: {
                nombre: "MARIA",
                apellido: "GOMEZ",
                numero_dni: "28987654",
                fecha_vencimiento: "2031-04-18"
            },
            vencido: false,
            estado: "aprobado"
        },
        {
            tipo: "licencia",
            pagina: 2,
            confianza: 0.88,
            camposIlegibles: ["direccion"],
            datos: {
                nombre: "MARIA",
                apellido: "GOMEZ",
                clase: "E1",
                numero_licencia: "28987654",
                fecha_vencimiento: "2026-12-10"
            },
            vencido: false,
            estado: "aprobado"
        },
        {
            tipo: "cpe",
            pagina: 3,
            confianza: 0.79,
            camposIlegibles: ["destino"],
            datos: {
                numero_cpe: "00000-00012345",
                numero_turno: "NM32001234",
                planta_codigo: "20573",
                dominio_chasis: "AE123CD",
                dominio_acoplado: "AF456GH",
                grano_especie: "SOJA",
                peso_neto_kg: "31000",
                fecha_emision: "2026-11-28",
                fecha_vencimiento: "2026-11-20"
            },
            vencido: true,
            estado: "rechazado"
        }
    ],
    files: [
        { index: 0, name: "dni.png", mimeType: "image/png", size: 24576 },
        { index: 1, name: "licencia.png", mimeType: "image/png", size: 31232 },
        { index: 2, name: "cpe.png", mimeType: "image/png", size: 18944 }
    ]
};

export type DocumentList = {
    items: DocumentBatch[];
    pagination: { page: number; pageSize: number; total: number; count: number };
};

export function listDocuments(params: { page?: number; pageSize?: number } = {}): Promise<DocumentList> {
    if (DATOS_LOCALES) {
        const items = [detalleLocal, loteAmarillo];
        return Promise.resolve({ items, pagination: { page: 1, pageSize: 100, total: items.length, count: items.length } });
    }
    const query = new URLSearchParams();
    if (params.page !== undefined) query.set("page", String(params.page));
    if (params.pageSize !== undefined) query.set("pageSize", String(params.pageSize));
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return api.get<DocumentList>(`/documents${suffix}`);
}

// Con `entityId` el legajo queda colgado de un camionero, camión o viaje de la
// empresa (el back verifica que sea suyo).
export function uploadDocuments(files: File[], referencia?: string, entityType = "legajo", entityId?: number) {
    const form = new FormData();
    form.append("entityType", entityType);
    if (entityId !== undefined) form.append("entityId", String(entityId));
    form.append("referencia", referencia ?? "");
    for (const file of files) form.append("files", file);
    return api.upload<Envelope<DocumentBatch>>("/documents", form);
}

export function getDocumentBatch(id: string) {
    if (DATOS_LOCALES && id === detalleLocal.id) {
        return Promise.resolve({ success: true, data: detalleLocal });
    }
    return api.get<Envelope<DocumentBatchDetail>>(`/documents/${encodeURIComponent(id)}`);
}

export function validateDocumentBatch(id: string, context: DocumentValidationContext) {
    if (DATOS_LOCALES && id === detalleLocal.id) {
        return Promise.resolve({ success: true, data: validacionLocal });
    }
    return api.post<Envelope<DocumentValidationResult>>(`/documents/${encodeURIComponent(id)}/validate`, context);
}
