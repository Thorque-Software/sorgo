import { BadRequest } from "bradb";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import type { UploadFile } from "../../lib/storage/types";

export const maxDocumentFiles = 10;
export const maxDocumentFileBytes = 10 * 1024 * 1024;

const allowedExtensions = new Set(["jpg", "jpeg", "png", "webp", "pdf"]);

const extensionToMime: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    pdf: "application/pdf"
};

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: maxDocumentFileBytes,
        files: maxDocumentFiles
    }
});

export function documentsUpload(
    req: Request,
    res: Response,
    next: NextFunction
) {
    upload.array("files", maxDocumentFiles)(req, res, (error: unknown) => {
        if (error instanceof multer.MulterError) {
            if (error.code === "LIMIT_FILE_SIZE") {
                return next(
                    new BadRequest("Cada archivo puede pesar hasta 10 MB")
                );
            }
            if (
                error.code === "LIMIT_FILE_COUNT" ||
                error.code === "LIMIT_UNEXPECTED_FILE"
            ) {
                return next(
                    new BadRequest(
                        `Se pueden subir hasta ${maxDocumentFiles} archivos en el campo "files"`
                    )
                );
            }
            return next(new BadRequest(`Error al subir el archivo: ${error.message}`));
        }
        if (error) return next(error);
        next();
    });
}

export function toUploadFiles(
    files: Express.Multer.File[] | undefined
): UploadFile[] {
    if (!files || files.length === 0) {
        throw new BadRequest('Se requiere al menos un archivo en el campo "files"');
    }

    return files.map((file) => {
        const ext = file.originalname.split(".").pop()?.toLowerCase() ?? "";
        if (!allowedExtensions.has(ext)) {
            throw new BadRequest(
                "Formato no soportado. Usá JPG, PNG, WEBP o PDF"
            );
        }

        const knownMime =
            file.mimetype.startsWith("image/") ||
            file.mimetype === "application/pdf";
        const mimeType = knownMime ? file.mimetype : extensionToMime[ext];

        return {
            name: file.originalname,
            mimeType,
            ext,
            buffer: file.buffer
        };
    });
}
