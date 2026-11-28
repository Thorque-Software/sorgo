import { createOcrReaderMock } from "./mock";
import { createOpenAICompatibleClient } from "./provider";
import { createOcrReader, type OcrReader } from "./reader";

export { buildOcrResult, nameKey, normalizeCuit, normalizeDni, normalizeDominio, normalizeName, toIsoDate } from "./normalize";
export { createOcrReaderMock } from "./mock";
export { createOpenAICompatibleClient } from "./provider";
export { createOcrReader } from "./reader";
export { criticalFields } from "./critical";
export { toFileInput, type FileInput } from "./file";
export { documentTypes } from "./schema";

export type { OcrReader, OcrReaderResult } from "./reader";
export type { TokenUsage } from "./provider";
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

type OcrEnv = {
    DEEPSEEK_API_KEY?: string;
    OPENAI_API_KEY?: string;
    OCR_MODE?: string;
    OCR_MODEL?: string;
    OCR_BASE_URL?: string;
};

type OcrProvider = "deepseek" | "openai";

const providerDefaults: Record<
    OcrProvider,
    { baseURL: string; model: string; keyName: string }
> = {
    deepseek: {
        baseURL: "https://api.deepseek.com",
        model: "deepseek-flash",
        keyName: "DEEPSEEK_API_KEY"
    },
    openai: {
        baseURL: "https://api.openai.com/v1",
        model: "gpt-5.4-mini",
        keyName: "OPENAI_API_KEY"
    }
};

export type OcrConfig =
    | { mode: "mock" }
    | {
          mode: "api";
          provider: OcrProvider;
          apiKey: string;
          baseURL: string;
          model: string;
      };

const apiKeyOf = (env: OcrEnv, provider: OcrProvider) =>
    provider === "deepseek"
        ? env.DEEPSEEK_API_KEY?.trim()
        : env.OPENAI_API_KEY?.trim();

const apiConfig = (
    env: OcrEnv,
    provider: OcrProvider,
    apiKey: string
): OcrConfig => {
    const defaults = providerDefaults[provider];
    return {
        mode: "api",
        provider,
        apiKey,
        baseURL: env.OCR_BASE_URL?.trim() || defaults.baseURL,
        model: env.OCR_MODEL?.trim() || defaults.model
    };
};

/**
 * Resuelve proveedor y modelo:
 * - `OCR_MODE=deepseek` / `openai`: fuerza uno y exige su key.
 * - `OCR_MODE=mock`: fixtures.
 * - `auto`: DeepSeek si hay key, después OpenAI; si no hay ninguna, mock.
 */
export function resolveOcrConfig(env: OcrEnv = process.env): OcrConfig {
    const mode = (env.OCR_MODE ?? "auto").trim().toLowerCase();

    if (mode === "mock") return { mode: "mock" };

    if (mode === "deepseek" || mode === "openai") {
        const apiKey = apiKeyOf(env, mode);
        if (!apiKey) {
            throw new Error(
                `OCR_MODE=${mode} requiere ${providerDefaults[mode].keyName} en el entorno`
            );
        }
        return apiConfig(env, mode, apiKey);
    }

    const deepseekKey = apiKeyOf(env, "deepseek");
    if (deepseekKey) return apiConfig(env, "deepseek", deepseekKey);

    const openaiKey = apiKeyOf(env, "openai");
    if (openaiKey) return apiConfig(env, "openai", openaiKey);

    return { mode: "mock" };
}

/** Construye el lector según la configuración resuelta. */
export function createOcrReaderFromEnv(env: OcrEnv = process.env): OcrReader {
    const config = resolveOcrConfig(env);
    if (config.mode === "mock") return createOcrReaderMock();

    return createOcrReader({
        client: createOpenAICompatibleClient({
            apiKey: config.apiKey,
            baseURL: config.baseURL,
            imageDetail: config.provider === "openai" ? "high" : undefined
        }),
        model: config.model
    });
}
