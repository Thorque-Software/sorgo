import type {
    DocumentReviewStatus
} from "./documents.schema";
import type {
    DocumentValidationResult,
    Semaforo
} from "./documents.types";

export type EffectiveReview = {
    semaforoEfectivo: Semaforo;
    apto: boolean;
    puedeEmitirQr: boolean;
};

/**
 * El semáforo automático no se pisa: la revisión manual se expone como un
 * estado efectivo. Aprobar un amarillo habilita el QR; un rechazo manual
 * siempre bloquea, incluso si el OCR había dado verde.
 */
export function effectiveReview(
    validation: DocumentValidationResult | null,
    status: DocumentReviewStatus
): EffectiveReview {
    if (status === "rechazado") {
        return {
            semaforoEfectivo: "rojo",
            apto: false,
            puedeEmitirQr: false
        };
    }

    if (!validation) {
        return {
            semaforoEfectivo: "en_revision",
            apto: false,
            puedeEmitirQr: false
        };
    }

    if (status === "aprobado" && validation.semaforo !== "rojo") {
        return {
            semaforoEfectivo: "verde",
            apto: true,
            puedeEmitirQr: true
        };
    }

    return {
        semaforoEfectivo: validation.semaforo,
        apto: validation.apto,
        puedeEmitirQr: validation.puedeEmitirQr
    };
}

export function computeReviewStatus(
    documents: Array<{ estado: string }>
): DocumentReviewStatus {
    if (documents.some((doc) => doc.estado === "rechazado")) {
        return "rechazado";
    }
    if (
        documents.length > 0 &&
        documents.every((doc) => doc.estado === "aprobado")
    ) {
        return "aprobado";
    }
    return "pendiente";
}
