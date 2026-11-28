import "dotenv/config";
import { z } from "zod";

const NODE_ENVS = ["dev", "staging", "prod"] as const;
type NodeEnv = (typeof NODE_ENVS)[number];

const strToNumber = (defaultValue: string) =>
    z
        .string()
        .default(defaultValue)
        .transform(Number);

const optionalText = z.preprocess(
    (value) =>
        typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().optional()
);

const schema = z
    .object({
        // Entorno de ejecución del proceso (ver .env y Dockerfile).
        NODE_ENV: z.enum(NODE_ENVS).default("dev"),

        PORT: strToNumber("3000"),  // Puerto interno de Express

        // Ruta completa del host. en prod eg: https://example.com/api/v1/
        HOST: z.string().default("http://localhost:3000"),

        // Orígenes permitidos para CORS, separados por coma (ver
        // src/app.ts). Nunca abierto a cualquier origen.
        CORS_ORIGIN: z.string().default("http://localhost:3000"),

        JWT_SECRET: z.string(),
        JWT_EXPIRES_IN: z.string().default("24h"),

        // OCR de documentos contra OpenAI o DeepSeek. Sin key se usa el modo
        // mock, que sirve para tests y para la demo sin proveedor externo.
        OPENAI_API_KEY: optionalText,
        DEEPSEEK_API_KEY: optionalText,
        OCR_MODE: z
            .enum(["auto", "mock", "deepseek", "openai"])
            .default("auto"),
        OCR_MODEL: optionalText,
        OCR_BASE_URL: optionalText,
        DOCUMENTS_DIR: z.string().default("files/documents"),

        DB_HOST: z.string().default("localhost"),
        DB_USER: z.string(),
        DB_PASS: z.string(),
        DB_PORT: z.string().default("5432"),
        DB_NAME: z.string(),

        // Sin clave se rutea con OSRM: anda igual, pero sin tránsito en vivo
        // ni restricciones de camión (ver src/lib/routing/).
        TOMTOM_API_KEY: z.string().optional()
    })
    .transform((env) => ({
        ...env,
        DATABASE_URL: `postgres://${env.DB_USER}:${env.DB_PASS}@${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME}`,
    }));

const isNodeEnv = (value: string | undefined): value is NodeEnv =>
    value !== undefined && (NODE_ENVS as readonly string[]).includes(value);

const currentEnvironment = (source: NodeJS.ProcessEnv): NodeEnv =>
    isNodeEnv(source.NODE_ENV) ? source.NODE_ENV : "dev";

const formatIssues = (error: z.ZodError): string =>
    error.issues
        .map((issue) => `  - ${issue.path.join(".") || "(configuración)"}: ${issue.message}`)
        .join("\n");

const buildInvalidNodeEnvError = (value: string, error: z.ZodError) =>
    new Error(
        `NODE_ENV inválido: "${value}". Valores permitidos: ${NODE_ENVS.join(", ")}.\n` +
            `Variables con problemas:\n${formatIssues(error)}`
    );

const buildConfigError = (source: NodeJS.ProcessEnv, error: z.ZodError) => {
    if (source.NODE_ENV !== undefined && !isNodeEnv(source.NODE_ENV)) {
        return buildInvalidNodeEnvError(source.NODE_ENV, error);
    }

    return new Error(
        `Configuración inválida para el entorno "${currentEnvironment(source)}".\n` +
            `Variables con problemas:\n${formatIssues(error)}`
    );
};

const parseEnv = (source: NodeJS.ProcessEnv) => {
    const result = schema.safeParse(source);
    if (!result.success) {
        throw buildConfigError(source, result.error);
    }
    return result.data;
};

/*
 * El onebox (como casi cualquier plataforma) pone NODE_ENV=production en prod:
 * se acepta y se traduce a los nombres de acá.
 */
const NODE_ENV_ALIASES: Record<string, NodeEnv> = {
    production: "prod",
    development: "dev"
};

const withNodeEnvAlias = (source: NodeJS.ProcessEnv): NodeJS.ProcessEnv => ({
    ...source,
    NODE_ENV: NODE_ENV_ALIASES[source.NODE_ENV ?? ""] ?? source.NODE_ENV
});

export const env = parseEnv(withNodeEnvAlias(process.env));
