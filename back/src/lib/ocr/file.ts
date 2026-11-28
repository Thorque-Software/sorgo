const allowedExtensions = ["jpg", "jpeg", "png", "webp", "pdf"] as const;
type AllowedExtension = (typeof allowedExtensions)[number];

const extensionToMime: Record<AllowedExtension, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    pdf: "application/pdf"
};

export type FileInput = {
    fileName: string;
    buffer: Buffer;
    mimeType: string;
    ext: AllowedExtension;
};

export function toFileInput(
    fileName: string,
    buffer: Buffer,
    ext: string
): FileInput {
    const normalized = ext.toLowerCase().replace(/^\./, "");
    const allowed = (allowedExtensions as readonly string[]).includes(normalized)
        ? (normalized as AllowedExtension)
        : "jpg";

    return {
        fileName,
        buffer,
        mimeType: extensionToMime[allowed],
        ext: allowed
    };
}

export const isPdf = (file: FileInput) => file.mimeType === "application/pdf";

export type ImageSize = { width: number; height: number };

function pngSize(buffer: Buffer): ImageSize | null {
    const isPng =
        buffer.length >= 24 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47;
    if (!isPng) return null;

    return {
        width: buffer.readUInt32BE(16),
        height: buffer.readUInt32BE(20)
    };
}

const isStartOfFrame = (marker: number) =>
    marker >= 0xc0 &&
    marker <= 0xcf &&
    marker !== 0xc4 &&
    marker !== 0xc8 &&
    marker !== 0xcc;

function jpegSize(buffer: Buffer): ImageSize | null {
    const isJpeg =
        buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8;
    if (!isJpeg) return null;

    let offset = 2;
    while (offset + 9 < buffer.length) {
        if (buffer[offset] !== 0xff) {
            offset += 1;
            continue;
        }
        const marker = buffer[offset + 1];
        if (isStartOfFrame(marker)) {
            return {
                height: buffer.readUInt16BE(offset + 5),
                width: buffer.readUInt16BE(offset + 7)
            };
        }
        offset += 2 + buffer.readUInt16BE(offset + 2);
    }

    return null;
}

// Lee el tamaño sin decodificar la imagen. Sirve para detectar cargas de baja
// resolución y mandarlas a revisión aunque el modelo esté conforme.
export function imageSize(buffer: Buffer): ImageSize | null {
    return pngSize(buffer) ?? jpegSize(buffer);
}
