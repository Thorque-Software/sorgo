import { randomUUID } from "node:crypto";
import { BadRequest, NotFound } from "bradb";
import { todayInArgentina } from "../../lib/argentinaDate";
import {
    buildOcrResult,
    toFileInput,
    type OcrReader
} from "../../lib/ocr";
import type {
    DocumentStorage,
    UploadFile
} from "../../lib/storage/types";
import type { DocumentsRepository } from "./documents.repository";
import {
    documentBatchStatuses,
    documentStates,
    type DocumentBatchRow,
    type DocumentBatchStatus,
    type DocumentEntityType
} from "./documents.schema";
import type { DocumentListQuery } from "./documents.validator";

export type DocumentsLogger = {
    info: (message: string) => unknown;
    warn: (message: string) => unknown;
    error: (message: string, error?: unknown) => unknown;
};

export type DocumentsServiceDeps = {
    repository: DocumentsRepository;
    storage: DocumentStorage;
    reader: OcrReader;
    logger: DocumentsLogger;
};

const newPublicId = () =>
    `doc_${randomUUID().replace(/-/g, "").slice(0, 16)}`;

const describe = (error: unknown) =>
    error instanceof Error ? error.message : String(error);

function toSummary(batch: DocumentBatchRow) {
    const documentos = batch.ocrResult?.documentos ?? [];
    return {
        id: batch.publicId,
        status: batch.status,
        entityType: batch.entityType,
        entityId: batch.entityId,
        referencia: batch.referencia,
        fileCount: batch.fileCount,
        pageCount: batch.pageCount,
        tipoDocumentos: [...new Set(documentos.map((doc) => doc.tipo))],
        vencidos: documentos.filter((doc) => doc.vencido === true).length,
        noDetectados: batch.ocrResult?.no_detectados ?? [],
        error: batch.error,
        createdAt: batch.createdAt,
        processedAt: batch.processedAt
    };
}

export function createDocumentsService({
    repository,
    storage,
    reader,
    logger
}: DocumentsServiceDeps) {
    const upload = async ({
        uploadedBy,
        files,
        entityType,
        entityId,
        referencia
    }: {
        uploadedBy: number;
        files: UploadFile[];
        entityType: DocumentEntityType;
        entityId?: number;
        referencia: string | null;
    }) => {
        if (files.length === 0) {
            throw new BadRequest("Se requiere al menos un archivo");
        }

        const publicId = newPublicId();
        const stored = await storage.saveBatch(publicId, files);
        const batch = await repository.createBatch({
            publicId,
            uploadedBy,
            entityType,
            entityId: entityId ?? null,
            referencia,
            fileCount: stored.length,
            pageCount: stored.length,
            files: stored
        });

        // El alta responde 202 y la lectura sigue en background. La cola
        // periódica levanta este trabajo si el proceso se reinicia.
        setImmediate(() => void processQueued(batch.id));

        return toSummary(batch);
    };

    const list = async (query: DocumentListQuery) => {
        const { items, total } = await repository.list(query);
        return {
            items: items.map(toSummary),
            total,
            page: query.page,
            pageSize: query.pageSize
        };
    };

    const getOne = async (publicId: string) => {
        const batch = await repository.findByPublicId(publicId);
        if (!batch) throw new NotFound("Carga de documentos no encontrada");

        const documentos = await repository.listDocuments(batch.id);
        return {
            ...toSummary(batch),
            documentos,
            files: batch.files.map((file, index) => ({
                index,
                name: file.name,
                mimeType: file.mimeType,
                size: file.size
            }))
        };
    };

    const getFile = async (publicId: string, index: number) => {
        const batch = await repository.findByPublicId(publicId);
        if (!batch) throw new NotFound("Carga de documentos no encontrada");

        const file = batch.files[index];
        if (!file) throw new NotFound("Archivo no encontrado");

        return {
            path: storage.absolutePath(file.path),
            mimeType: file.mimeType,
            name: file.name
        };
    };

    // Un error de lectura no debe tirar el worker: la carga queda `failed` con
    // el motivo y la cola sigue con las demás.
    const processQueued = async (
        id: number
    ): Promise<DocumentBatchStatus | null> => {
        const batch = await repository.claim(id);
        if (!batch) return null;

        try {
            const pages = await Promise.all(
                batch.files.map(async (file) =>
                    toFileInput(
                        file.name,
                        await storage.read(file.path),
                        file.ext
                    )
                )
            );

            const read = await reader.readPages(pages);
            if (!read.success) throw new Error(read.message);

            const result = buildOcrResult(read.data, {
                pageCount: batch.pageCount,
                today: todayInArgentina()
            });

            await repository.replaceDocuments(
                batch.id,
                result.documentos.map((doc) => ({
                    tipo: doc.tipo,
                    pagina: doc.pagina,
                    confianza: doc.confianza,
                    camposIlegibles: doc.campos_ilegibles,
                    datos: doc.datos as Record<string, unknown>,
                    vencido: doc.vencido,
                    estado: documentStates.detectado
                }))
            );

            await repository.updateBatch(batch.id, {
                status: documentBatchStatuses.done,
                rawResult: read.data,
                ocrResult: result,
                usage: read.usage,
                error: null,
                processedAt: new Date()
            });

            logger.info(
                `[documents:${batch.publicId}] ${result.documentos.length} documento(s)`
            );
            return documentBatchStatuses.done;
        } catch (error) {
            logger.error(`[documents:${batch.publicId}] lectura fallida`, error);
            await repository.failBatch(
                batch.id,
                `No pudimos leer los documentos: ${describe(error)}`
            );
            return documentBatchStatuses.failed;
        }
    };

    return {
        upload,
        list,
        getOne,
        getFile,
        processQueued
    };
}

export type DocumentsService = ReturnType<typeof createDocumentsService>;
