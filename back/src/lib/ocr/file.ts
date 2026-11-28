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
