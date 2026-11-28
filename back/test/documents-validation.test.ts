import { describe, expect, it } from "vitest";
import {
    buildOcrResult,
    createOcrReaderMock,
    type OcrResult
} from "../src/lib/ocr";
import type { FileInput } from "../src/lib/ocr/file";
import type { DocumentValidationContext } from "../src/modules/documents/documents.types";
import { validateDocuments } from "../src/modules/documents/documents.validation";

const page = (fileName: string): FileInput => ({
    fileName,
    buffer: Buffer.from(""),
    mimeType: "image/png",
    ext: "png"
});

const context: DocumentValidationContext = {
    fechaViaje: "2026-11-28",
    driver: {
        nombre: "JUAN CARLOS",
        apellido: "PÉREZ",
        dni: "30123456",
        cuit: "20301234563",
        licenciaNumero: "30123456",
        licenciaClase: "E1"
    },
    vehicle: {
        dominio: "AB123CD",
        dominioAcoplado: "AC456DE",
        tipo: "articulado",
        chasis: "9BSR4500000000000"
    },
    trip: {
        plantaCodigo: "20573",
        numeroTurno: "NM32009999",
        campania: "2526",
        especie: "SOJA",
        pesoBrutoKg: 45000,
        pesoTaraKg: 15000,
        pesoNetoKg: 30000
    },
    carrier: {
        nombre: "TRANSPORTE LOS PRIMOS S.A.",
        cuit: "30712345678"
    }
};

async function fullLegajo(): Promise<OcrResult> {
    const reader = createOcrReaderMock();
    const read = await reader.readPages([
        page("dni.png"),
        page("licencia.png"),
        page("seguro.png"),
        page("cedula.png"),
        page("vtv.png"),
        page("cpe.png"),
        page("cupo.png")
    ]);
    if (!read.success) throw new Error(read.message);

    return buildOcrResult(read.data, {
        pageCount: 7,
        today: "2026-11-28"
    });
}

const withCpeChange = (result: OcrResult, change: Record<string, unknown>) => ({
    ...result,
    documentos: result.documentos.map((doc) =>
        doc.tipo === "cpe"
            ? { ...doc, datos: { ...doc.datos, ...change } }
            : doc
    )
}) as OcrResult;

describe("validación de documentos", () => {
    it("devuelve verde con el legajo completo y el contexto correcto", async () => {
        const result = await fullLegajo();
        const validation = validateDocuments({
            result,
            context,
            referenceDate: "2026-11-28"
        });

        expect(validation.semaforo).toBe("verde");
        expect(validation.apto).toBe(true);
        expect(validation.puedeEmitirQr).toBe(true);
        expect(validation.checks.filter((c) => c.severity === "error")).toEqual(
            []
        );
    });

    it("marca rojo cuando vence el seguro", async () => {
        const result = await fullLegajo();
        const validation = validateDocuments({
            result,
            context,
            referenceDate: "2027-06-01"
        });

        expect(validation.semaforo).toBe("rojo");
        expect(validation.puedeEmitirQr).toBe(false);
        expect(validation.checks).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    code: "DOC_VENCIDO",
                    documento: "seguro",
                    severity: "error"
                })
            ])
        );
    });

    it("marca rojo si falta la VTV", async () => {
        const result = await fullLegajo();
        const missing: OcrResult = {
            documentos: result.documentos.filter((doc) => doc.tipo !== "vtv"),
            no_detectados: [...result.no_detectados, "vtv"]
        };
        const validation = validateDocuments({
            result: missing,
            context,
            referenceDate: "2026-11-28"
        });

        expect(validation.semaforo).toBe("rojo");
        expect(validation.checks).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    code: "DOC_FALTANTE",
                    documento: "vtv",
                    severity: "error"
                })
            ])
        );
    });

    it("marca rojo si el dominio del viaje no coincide", async () => {
        const result = await fullLegajo();
        const validation = validateDocuments({
            result,
            context: {
                ...context,
                vehicle: { ...context.vehicle, dominio: "ZZ999ZZ" }
            },
            referenceDate: "2026-11-28"
        });

        expect(validation.semaforo).toBe("rojo");
        expect(validation.checks).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    code: "PATENTE_NO_COINCIDE",
                    severity: "error"
                })
            ])
        );
    });

    it("marca rojo si la CPE tiene contingencia", async () => {
        const result = await fullLegajo();
        const validation = validateDocuments({
            result: withCpeChange(result, { contingencia: "SI" }),
            context,
            referenceDate: "2026-11-28"
        });

        expect(validation.semaforo).toBe("rojo");
        expect(validation.checks).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    code: "CPE_ESTADO_INVALIDO",
                    field: "contingencia",
                    severity: "error"
                })
            ])
        );
    });

    it("marca rojo si el turno del cupo no coincide", async () => {
        const result = await fullLegajo();
        const validation = validateDocuments({
            result,
            context: {
                ...context,
                trip: { ...context.trip, numeroTurno: "OTRO999" }
            },
            referenceDate: "2026-11-28"
        });

        expect(validation.semaforo).toBe("rojo");
        expect(validation.checks).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    code: "CPE_TURNO_NO_COINCIDE",
                    severity: "error"
                })
            ])
        );
    });

    it("marca amarillo si la confianza de un documento es baja", async () => {
        const result = await fullLegajo();
        const lowConfidence: OcrResult = {
            ...result,
            documentos: result.documentos.map((doc) =>
                doc.tipo === "licencia" ? { ...doc, confianza: 0.5 } : doc
            )
        };
        const validation = validateDocuments({
            result: lowConfidence,
            context,
            referenceDate: "2026-11-28"
        });

        expect(validation.semaforo).toBe("amarillo");
        expect(validation.apto).toBe(true);
        expect(validation.puedeEmitirQr).toBe(false);
        expect(validation.checks).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    code: "OCR_BAJA_CONFIANZA",
                    documento: "licencia",
                    severity: "warning"
                })
            ])
        );
    });

    it("marca rojo si la CPE está duplicada", async () => {
        const result = await fullLegajo();
        const validation = validateDocuments({
            result,
            context,
            referenceDate: "2026-11-28",
            cpeDuplicada: true
        });

        expect(validation.semaforo).toBe("rojo");
        expect(validation.checks).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    code: "CPE_DUPLICADA",
                    severity: "error"
                })
            ])
        );
    });
});
