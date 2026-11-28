import * as dotenv from "dotenv";
import { readFile, readdir } from "node:fs/promises";
import { basename, extname, join, resolve } from "node:path";
import { todayInArgentina } from "../src/lib/argentinaDate";
import {
    buildOcrResult,
    createOcrReaderFromEnv,
    resolveOcrConfig,
    toFileInput,
    type FileInput
} from "../src/lib/ocr";

// Acepta back/.env o el .env de la raíz del repo (donde el equipo suele
// cargar la key). El primero que exista gana; no se sobreescriben variables.
dotenv.config({ path: resolve(process.cwd(), ".env"), quiet: true });
dotenv.config({ path: resolve(import.meta.dir, "../../.env"), quiet: true });

const samplesDir = resolve(
    import.meta.dir,
    "../../docs/ejemplos-documentos/muestras-ficticias"
);

const imageExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);

async function samplePaths(): Promise<string[]> {
    const entries = await readdir(samplesDir);
    return entries
        .filter((entry) => imageExtensions.has(extname(entry).toLowerCase()))
        .sort((a, b) => a.localeCompare(b))
        .map((entry) => join(samplesDir, entry));
}

async function toInput(path: string): Promise<FileInput> {
    return toFileInput(
        basename(path),
        await readFile(path),
        extname(path)
    );
}

async function main() {
    const args = process.argv.slice(2);
    if (args.includes("--help") || args.includes("-h")) {
        console.log(
            "Uso: bun run ocr [archivos...]\n" +
                "Sin archivos, lee las muestras ficticias de docs/ejemplos-documentos/muestras-ficticias."
        );
        return;
    }

    const paths = args.length > 0 ? args.map((path) => resolve(path)) : await samplePaths();
    if (paths.length === 0) {
        throw new Error("No hay archivos para leer");
    }

    const pages = await Promise.all(paths.map(toInput));
    const config = resolveOcrConfig();
    const reader = createOcrReaderFromEnv();
    const mode =
        config.mode === "mock"
            ? "mock"
            : `${config.provider}:${config.model}`;

    const startedAt = Date.now();
    const read = await reader.readPages(pages);
    if (!read.success) {
        throw new Error(read.message);
    }

    const result = buildOcrResult(read.data, {
        pageCount: pages.length,
        today: todayInArgentina()
    });

    console.error(
        `[ocr] ${mode} · ${pages.length} página(s) · ${Date.now() - startedAt} ms · ` +
            `${read.usage.totalTokens} tokens · ` +
            `${result.documentos.length} documento(s)`
    );
    console.log(JSON.stringify(result, null, 2));
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
