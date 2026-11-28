import { createOcrReaderMock } from "./mock";
import { createOpenAICompatibleClient } from "./provider";
import { createOcrReader, type OcrReader } from "./reader";

export { buildOcrResult, nameKey, normalizeCuit, normalizeDni, normalizeDominio, normalizeName, toIsoDate } from "./normalize";
export { createOcrReaderMock } from "./mock";
export { createOpenAICompatibleClient } from "./provider";
export { createOcrReader } from "./reader";
export { toFileInput, type FileInput } from "./file";
export { documentTypes } from "./schema";

export type { OcrReader, OcrReaderResult } from "./reader";
export type {
    CedulaVerdeDatos,
    CpeDatos,
    CupoDatos,
    DniDatos,
    DocumentType,
    DocumentoValido,
    Extraccion,
    LicenciaDatos,
    OcrDocument,
    OcrResult,
    SeguroDatos,
    VtvDatos
} from "./schema";

const deepseekBaseURL = "https://api.deepseek.com";
const defaultModel = "deepseek-flash";

type OcrEnv = {
    DEEPSEEK_API_KEY?: string;
    // Se acepta por compatibilidad con entornos viejos, pero el proveedor
    // configurado para Sorgo es DeepSeek.
    OPENAI_API_KEY?: string;
    OCR_MODE?: string;
    OCR_MODEL?: string;
    OCR_BASE_URL?: string;
};

/**
 * Construye el lector según el entorno:
 * - `OCR_MODE=mock` o sin API key: fixtures locales.
 * - `OCR_MODE=deepseek` o `auto` con key: API de DeepSeek.
 */
export function createOcrReaderFromEnv(env: OcrEnv = process.env): OcrReader {
    const apiKey =
        env.DEEPSEEK_API_KEY?.trim() || env.OPENAI_API_KEY?.trim();
    const mode = (env.OCR_MODE ?? "auto").trim().toLowerCase();

    if (mode === "mock" || (mode === "auto" && !apiKey)) {
        return createOcrReaderMock();
    }

    if (!apiKey) {
        throw new Error(
            "OCR_MODE=deepseek requiere DEEPSEEK_API_KEY en el entorno"
        );
    }

    return createOcrReader({
        client: createOpenAICompatibleClient({
            apiKey,
            baseURL: env.OCR_BASE_URL?.trim() || deepseekBaseURL
        }),
        model: env.OCR_MODEL?.trim() || defaultModel
    });
}
