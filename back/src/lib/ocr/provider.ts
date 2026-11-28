const describeError = (error: unknown): string => {
    if (!(error instanceof Error)) return String(error);
    const cause = (error as { cause?: unknown }).cause;
    return cause !== null && cause !== undefined && cause !== error
        ? `${error.name}: ${error.message} (cause=${describeError(cause)})`
        : `${error.name}: ${error.message}`;
};

export type TokenUsage = {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
};

export type ChatContentPart =
    | { type: "text"; text: string }
    | { type: "image"; mimeType: string; buffer: Buffer };

export type ChatMessage =
    | { role: "system"; content: string }
    | { role: "user"; content: string | ChatContentPart[] }
    | { role: "assistant"; content: string };

export type ChatRequest = {
    model: string;
    messages: ChatMessage[];
};

export type ChatResponse = {
    content: string;
    usage: TokenUsage;
};

export interface ChatClient {
    chat(request: ChatRequest): Promise<ChatResponse>;
}

type OpenAICompatibleConfig = {
    apiKey: string;
    baseURL?: string;
    timeoutMs?: number;
    imageDetail?: "auto" | "low" | "high";
};

const defaultBaseURL = "https://api.openai.com/v1";

const toOpenAIContentPart = (
    part: ChatContentPart,
    detail?: "auto" | "low" | "high"
) => {
    if (part.type === "text") {
        return { type: "text", text: part.text };
    }
    return {
        type: "image_url",
        image_url: {
            url: `data:${part.mimeType};base64,${part.buffer.toString("base64")}`,
            ...(detail ? { detail } : {})
        }
    };
};

const toOpenAIMessage = (
    message: ChatMessage,
    detail?: "auto" | "low" | "high"
) => {
    if (message.role === "user" && typeof message.content !== "string") {
        return {
            role: "user",
            content: message.content.map((part) =>
                toOpenAIContentPart(part, detail)
            )
        };
    }
    return { role: message.role, content: message.content };
};

type ChatCompletionResponse = {
    choices?: Array<{ message?: { content?: string | null } }>;
    usage?: {
        prompt_tokens?: number;
        completion_tokens?: number;
        total_tokens?: number;
    };
};

type CompletionConfig = OpenAICompatibleConfig & {
    baseURL: string;
    timeoutMs: number;
};

async function fetchCompletion(
    config: CompletionConfig,
    request: ChatRequest
): Promise<ChatCompletionResponse> {
    try {
        const response = await fetch(`${config.baseURL}/chat/completions`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${config.apiKey}`
            },
            body: JSON.stringify({
                model: request.model,
                messages: request.messages.map((message) =>
                    toOpenAIMessage(message, config.imageDetail)
                ),
                response_format: { type: "json_object" },
                temperature: 0
            }),
            signal: AbortSignal.timeout(config.timeoutMs)
        });

        if (!response.ok) {
            const body = await response.text().catch(() => "");
            throw new Error(
                `El proveedor OCR respondió HTTP ${response.status}: ${body.slice(0, 500)}`
            );
        }

        return (await response.json()) as ChatCompletionResponse;
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.startsWith("El proveedor OCR")
        ) {
            throw error;
        }
        throw new Error(
            `No se pudo llamar al proveedor OCR: ${describeError(error)}`,
            { cause: error }
        );
    }
}

function toChatResponse(data: ChatCompletionResponse): ChatResponse {
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.trim() === "") {
        throw new Error("El proveedor OCR devolvió una respuesta vacía");
    }

    return {
        content,
        usage: {
            inputTokens: data.usage?.prompt_tokens ?? 0,
            outputTokens: data.usage?.completion_tokens ?? 0,
            totalTokens: data.usage?.total_tokens ?? 0
        }
    };
}

/**
 * Cliente mínimo para APIs compatibles con OpenAI (OpenAI, DeepSeek, Gemini
 * por endpoint compatible, etc.). No usamos el SDK para no arrastrar una
 * dependencia extra al back de Sorgo.
 */
export function createOpenAICompatibleClient(
    config: OpenAICompatibleConfig
): ChatClient {
    const resolved: CompletionConfig = {
        ...config,
        baseURL: (config.baseURL ?? defaultBaseURL).replace(/\/+$/, ""),
        timeoutMs: config.timeoutMs ?? 120_000
    };

    return {
        async chat(request: ChatRequest): Promise<ChatResponse> {
            return toChatResponse(await fetchCompletion(resolved, request));
        }
    };
}
