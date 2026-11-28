export type UploadFile = {
    name: string;
    mimeType: string;
    ext: string;
    buffer: Buffer;
};

export type StoredFile = {
    name: string;
    mimeType: string;
    ext: string;
    size: number;
    path: string;
};

export interface DocumentStorage {
    saveBatch(publicId: string, files: UploadFile[]): Promise<StoredFile[]>;
    read(path: string): Promise<Buffer>;
    absolutePath(path: string): string;
    removeBatch(publicId: string): Promise<void>;
}
