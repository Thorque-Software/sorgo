import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, extname, join, resolve, sep } from "node:path";
import type {
    DocumentStorage,
    StoredFile,
    UploadFile
} from "./types";

const safeName = (name: string, fallback: string) => {
    const clean = basename(name)
        .replace(/[^\w.-]+/g, "_")
        .replace(/^_+|_+$/g, "");
    return clean || fallback;
};

/**
 * Storage local del legajo. Los archivos quedan fuera de `public/` y sólo se
 * sirven por el endpoint autenticado del módulo de documentos.
 */
export function createLocalDocumentStorage({
    baseDir = "files/documents"
}: {
    baseDir?: string;
} = {}): DocumentStorage {
    const root = resolve(baseDir);

    const safePath = (relative: string) => {
        const full = resolve(root, relative);
        if (full !== root && !full.startsWith(`${root}${sep}`)) {
            throw new Error("Ruta de archivo inválida");
        }
        return full;
    };

    return {
        async saveBatch(publicId, files: UploadFile[]): Promise<StoredFile[]> {
            const dir = join(root, publicId);
            await mkdir(dir, { recursive: true });

            return Promise.all(
                files.map(async (file, index) => {
                    const ext = extname(file.name).toLowerCase().replace(/^\./, "") || file.ext;
                    const name = `${index + 1}-${safeName(file.name, `documento.${ext}`)}`;
                    const relative = join(publicId, name);
                    await writeFile(safePath(relative), file.buffer);

                    return {
                        name: file.name,
                        mimeType: file.mimeType,
                        ext,
                        size: file.buffer.length,
                        path: relative
                    };
                })
            );
        },

        read(path) {
            return readFile(safePath(path));
        },

        absolutePath: safePath,

        async removeBatch(publicId) {
            await rm(safePath(publicId), { recursive: true, force: true });
        }
    };
}
