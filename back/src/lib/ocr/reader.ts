import { imageSize, isPdf, type FileInput } from "./file";
import { ocrPrompt, validationFeedbackPrompt } from "./prompt";
import { extraccionSchema, type Extraccion } from "./schema";
import type {
    ChatClient,
    ChatContentPart,
    ChatMessage,
    TokenUsage
} from "./provider";

export type OcrReaderResult =
    | { success: true; data: Extraccion; usage: TokenUsage }
    | { success: false; message: string; usage: TokenUsage };

export interface OcrReader {
    readPages(pages: FileInput[]): Promise<OcrReaderResult>;
}

const maxAttempts = 3;

const emptyUsage = (): TokenUsage => ({
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0
});

function buildMessages(pages: FileInput[]): ChatMessage[] {
    return [
        { role: "system", content: ocrPrompt },
        {
            role: "user",
            content: [
                {
                    type: "text",
                    text: `La carga tiene ${pages.length} página(s).`
                },
                ...pages.map(
                    (page): ChatContentPart => ({
                        type: "image",
                        mimeType: page.mimeType,
                        buffer: page.buffer
                    })
                )
            ]
        }
    ];
}

function addUsage(total: TokenUsage, delta: TokenUsage) {
    total.inputTokens += delta.inputTokens;
    total.outputTokens += delta.outputTokens;
    total.totalTokens += delta.totalTokens;
}

function parseJson(content: string): unknown {
    const cleaned = content
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/```$/i, "")
        .trim();

    try {
        return JSON.parse(cleaned);
    } catch {
        return undefined;
    }
}

const describe = (error: unknown) =>
    error instanceof Error ? error.message : String(error);

const minSidePx = 700;

// Una imagen chica pierde dígitos que el modelo igual puede "leer" con
// confianza alta. Si el lado menor no llega al mínimo, el documento va a
// revisión aunque el modelo esté conforme.
function withLowResolutionGate(
    pages: FileInput[],
    data: Extraccion
): Extraccion {
    const smallPages = new Set(
        pages.flatMap((page, index) => {
            const size = imageSize(page.buffer);
            if (!size) return [];
            return Math.min(size.width, size.height) < minSidePx
                ? [index + 1]
                : [];
        })
    );

    if (smallPages.size === 0) return data;

    return {
        ...data,
        documentos: data.documentos.map((doc) =>
            doc.tipo !== "otro" && smallPages.has(doc.pagina)
                ? { ...doc, confianza: Math.min(doc.confianza, 0.79) }
                : doc
        )
    };
}

/** Lector de documentos del legajo. No conoce HTTP, base de datos ni turnos. */
export function createOcrReader({
    client,
    model
}: {
    client: ChatClient;
    model: string;
}): OcrReader {
    async function call(
        messages: ChatMessage[],
        usage: TokenUsage,
        attempt: number
    ): Promise<OcrReaderResult> {
        const response = await client
            .chat({ model, messages })
            .catch((error: unknown) => ({ error }));
        if ("error" in response) {
            return { success: false, message: describe(response.error), usage };
        }
        addUsage(usage, response.usage);

        const parsed = extraccionSchema.safeParse(parseJson(response.content));
        if (parsed.success) return { success: true, data: parsed.data, usage };
        if (attempt >= maxAttempts) {
            return {
                success: false,
                message: `El modelo no devolvió el formato esperado: ${parsed.error.message}`,
                usage
            };
        }

        return call(
            [
                ...messages,
                { role: "assistant", content: response.content },
                {
                    role: "user",
                    content: validationFeedbackPrompt(parsed.error.issues)
                }
            ],
            usage,
            attempt + 1
        );
    }

    return {
        readPages: async (pages) => {
            if (pages.length === 0) {
                return {
                    success: false,
                    message: "La carga no tiene páginas",
                    usage: emptyUsage()
                };
            }

            if (pages.some(isPdf)) {
                return {
                    success: false,
                    message:
                        "PDF todavía no soportado en esta fase: subí una imagen (JPG/PNG) o convertí el PDF a imagen",
                    usage: emptyUsage()
                };
            }

            const read = await call(buildMessages(pages), emptyUsage(), 1);
            if (!read.success) return read;

            return {
                ...read,
                data: withLowResolutionGate(pages, read.data)
            };
        }
    };
}
