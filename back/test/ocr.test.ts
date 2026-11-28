import { describe, expect, it } from "vitest";
import {
    buildOcrResult,
    createOcrReader,
    createOcrReaderFromEnv,
    createOcrReaderMock,
    nameKey,
    normalizeCuit,
    normalizeDni,
    normalizeDominio,
    resolveOcrConfig,
    toIsoDate
} from "../src/lib/ocr";
import { extraccionSchema } from "../src/lib/ocr/schema";
import { imageSize, type FileInput } from "../src/lib/ocr/file";

const page = (fileName: string): FileInput => ({
    fileName,
    buffer: Buffer.from(""),
    mimeType: "image/png",
    ext: "png"
});

describe("normalización de documentos", () => {
    it("normaliza dominio", () => {
        expect(normalizeDominio("AB 123 CD")).toBe("AB123CD");
        expect(normalizeDominio("ac-456-de")).toBe("AC456DE");
        expect(normalizeDominio(null)).toBeNull();
    });

    it("normaliza fechas impresas", () => {
        expect(toIsoDate("05/10/2026")).toBe("2026-10-05");
        expect(toIsoDate("5 OCT 2026")).toBe("2026-10-05");
        expect(toIsoDate("2026-10-05")).toBe("2026-10-05");
        expect(toIsoDate("31/02/2026")).toBeNull();
    });

    it("normaliza CUIT y DNI", () => {
        expect(normalizeCuit("30-71234567-8")).toBe("30712345678");
        expect(normalizeDni("30.123.456")).toBe("30123456");
    });

    it("compara nombres sin acentos, puntuación ni orden", () => {
        expect(nameKey("Pérez, Juan Carlos")).toBe("CARLOS JUAN PEREZ");
        expect(nameKey("JUAN CARLOS PEREZ")).toBe("CARLOS JUAN PEREZ");
        expect(nameKey("Pérez, Juan Carlos")).toBe(
            nameKey("JUAN CARLOS PEREZ")
        );
    });
});

describe("schema de extracción", () => {
    it("acepta campos faltantes como null", () => {
        const parsed = extraccionSchema.parse({
            documentos: [
                {
                    tipo: "dni",
                    pagina: 1,
                    confianza: 0.9,
                    datos: {}
                }
            ]
        });

        const documento = parsed.documentos[0];
        expect(documento.tipo).toBe("dni");
        if (documento.tipo === "dni") {
            expect(documento.datos.numero_dni).toBeNull();
            expect(documento.campos_ilegibles).toEqual([]);
        }
    });

    it("trata el string 'null' como campo vacío", () => {
        const parsed = extraccionSchema.parse({
            documentos: [
                {
                    tipo: "dni",
                    pagina: 1,
                    confianza: 0.9,
                    datos: { of_identificacion: "null", nombre: "NULL" }
                }
            ]
        });

        const documento = parsed.documentos[0];
        if (documento.tipo === "dni") {
            expect(documento.datos.of_identificacion).toBeNull();
            expect(documento.datos.nombre).toBeNull();
        }
    });
});

describe("señal de revisión", () => {
    it("saca el CUIT pegado al nombre o a la razón social", () => {
        const parsed = extraccionSchema.parse({
            documentos: [
                {
                    tipo: "cpe",
                    pagina: 1,
                    confianza: 0.9,
                    datos: {
                        chofer: "PÉREZ, JUAN CARLOS - 20-30123456-3",
                        empresa_transportista:
                            "TRANSPORTE LOS PRIMOS - 30-71234567-8",
                        cuit_chofer: "20-30123456-3",
                        cuit_transportista: "30-71234567-8"
                    }
                }
            ]
        });

        const result = buildOcrResult(parsed, {
            pageCount: 1,
            today: "2026-11-28"
        });
        const cpe = result.documentos[0];
        if (cpe.tipo === "cpe") {
            expect(cpe.datos.chofer).toBe("PÉREZ, JUAN CARLOS");
            expect(cpe.datos.empresa_transportista).toBe(
                "TRANSPORTE LOS PRIMOS"
            );
        }
    });

    it("normaliza el RENSPA a dígitos", () => {
        const parsed = extraccionSchema.parse({
            documentos: [
                {
                    tipo: "cpe",
                    pagina: 1,
                    confianza: 0.9,
                    datos: { renspa: "12.345.678/0001" }
                }
            ]
        });

        const result = buildOcrResult(parsed, {
            pageCount: 1,
            today: "2026-11-28"
        });
        const cpe = result.documentos[0];
        if (cpe.tipo === "cpe") {
            expect(cpe.datos.renspa).toBe("123456780001");
        }
    });

    it("baja la confianza y marca el campo si falta un crítico", () => {
        const parsed = extraccionSchema.parse({
            documentos: [
                {
                    tipo: "dni",
                    pagina: 1,
                    confianza: 0.98,
                    datos: {
                        numero_dni: "30123456",
                        apellido: null,
                        nombre: "JUAN CARLOS"
                    }
                }
            ]
        });

        const result = buildOcrResult(parsed, {
            pageCount: 1,
            today: "2026-11-28"
        });
        const dni = result.documentos[0];
        expect(dni.confianza).toBeLessThan(0.8);
        expect(dni.campos_ilegibles).toContain("apellido");
    });
});

describe("configuración del lector", () => {
    it("sin API key usa el modo mock", () => {
        expect(createOcrReaderFromEnv({})).toBeDefined();
        expect(resolveOcrConfig({})).toEqual({ mode: "mock" });
    });

    it("detecta OpenAI por su key", () => {
        expect(
            resolveOcrConfig({
                OPENAI_API_KEY: "sk-test",
                OCR_MODE: "openai",
                OCR_MODEL: "gpt-5.4-mini"
            })
        ).toEqual({
            mode: "api",
            provider: "openai",
            apiKey: "sk-test",
            baseURL: "https://api.openai.com/v1",
            model: "gpt-5.4-mini"
        });
    });

    it("detecta DeepSeek por su key", () => {
        expect(
            resolveOcrConfig({
                DEEPSEEK_API_KEY: "sk-test",
                OCR_MODE: "deepseek"
            })
        ).toEqual({
            mode: "api",
            provider: "deepseek",
            apiKey: "sk-test",
            baseURL: "https://api.deepseek.com",
            model: "deepseek-flash"
        });
    });

    it("si se fuerza DeepSeek sin API key, falla con un error claro", () => {
        expect(() =>
            createOcrReaderFromEnv({ OCR_MODE: "deepseek" })
        ).toThrow(/DEEPSEEK_API_KEY/);
    });

    it("si se fuerza OpenAI sin API key, falla con un error claro", () => {
        expect(() =>
            createOcrReaderFromEnv({ OCR_MODE: "openai" })
        ).toThrow(/OPENAI_API_KEY/);
    });
});

describe("mock de OCR", () => {
    it("detecta el tipo por nombre de archivo", async () => {
        const reader = createOcrReaderMock();
        const result = await reader.readPages([
            page("dni.png"),
            page("licencia.png"),
            page("cpe.png")
        ]);

        expect(result.success).toBe(true);
        if (!result.success) return;

        expect(result.data.documentos.map((doc) => doc.tipo)).toEqual([
            "dni",
            "licencia",
            "cpe"
        ]);
    });

    it("construye el legajo completo normalizado", async () => {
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

        expect(read.success).toBe(true);
        if (!read.success) return;

        const result = buildOcrResult(read.data, {
            pageCount: 7,
            today: "2026-11-28"
        });

        expect(result.no_detectados).toEqual([]);
        expect(result.documentos).toHaveLength(7);

        const licencia = result.documentos.find(
            (doc) => doc.tipo === "licencia"
        );
        expect(licencia?.tipo).toBe("licencia");
        if (licencia?.tipo === "licencia") {
            expect(licencia.datos.numero_licencia).toBe("30123456");
            expect(licencia.datos.clase).toBe("E1");
            expect(licencia.vencido).toBe(false);
        }

        const cpe = result.documentos.find((doc) => doc.tipo === "cpe");
        expect(cpe?.tipo).toBe("cpe");
        if (cpe?.tipo === "cpe") {
            expect(cpe.datos.dominio_chasis).toBe("AB123CD");
            expect(cpe.datos.dominio_acoplado).toBe("AC456DE");
            expect(cpe.datos.numero_turno).toBe("NM32009999");
            expect(cpe.datos.peso_bruto_kg).toBe("45000");
        }
    });

    it("marca vencimientos contra la fecha del viaje", async () => {
        const reader = createOcrReaderMock();
        const read = await reader.readPages([page("vtv.png"), page("cpe.png")]);
        expect(read.success).toBe(true);
        if (!read.success) return;

        const result = buildOcrResult(read.data, {
            pageCount: 2,
            today: "2028-01-01"
        });

        expect(
            result.documentos.find((doc) => doc.tipo === "vtv")?.vencido
        ).toBe(true);
        expect(
            result.documentos.find((doc) => doc.tipo === "cpe")?.vencido
        ).toBe(true);
        expect(result.no_detectados).toContain("dni");
    });
});

describe("calidad de la imagen", () => {
    const png = (width: number, height: number): Buffer => {
        const buffer = Buffer.alloc(24);
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(
            buffer,
            0
        );
        buffer.writeUInt32BE(width, 16);
        buffer.writeUInt32BE(height, 20);
        return buffer;
    };

    it("lee el tamaño de un PNG", () => {
        expect(imageSize(png(600, 900))).toEqual({
            width: 600,
            height: 900
        });
    });

    it("baja la confianza de una imagen de baja resolución", async () => {
        const reader = createOcrReader({
            client: {
                chat: async () => ({
                    content: JSON.stringify({
                        documentos: [
                            {
                                tipo: "dni",
                                pagina: 1,
                                confianza: 0.99,
                                campos_ilegibles: [],
                                datos: {
                                    numero_dni: "30123456",
                                    apellido: "PÉREZ",
                                    nombre: "JUAN CARLOS",
                                    fecha_vencimiento: "2032-06-01"
                                }
                            }
                        ]
                    }),
                    usage: {
                        inputTokens: 0,
                        outputTokens: 0,
                        totalTokens: 0
                    }
                })
            },
            model: "test"
        });

        const read = await reader.readPages([
            {
                fileName: "dni.png",
                buffer: png(600, 900),
                mimeType: "image/png",
                ext: "png"
            }
        ]);

        expect(read.success).toBe(true);
        if (!read.success) return;
        expect(read.data.documentos[0].confianza).toBe(0.79);
    });
});
