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
import type { DocumentValidationContext } from "./documents.types";
import { computeReviewStatus, effectiveReview } from "./documents.review";
import { pendingValidation, validateDocuments } from "./documents.validation";
import type { DocumentListQuery } from "./documents.validator";

export type DocumentsLogger = {
    info: (message: string) => unknown;
    warn: (message: string) => unknown;
    error: (message: string, error?: unknown) => unknown;
};

// Quién hace el pedido, como viene en el token.
export type Solicitante = { id: number; role: string };

// Responde si un camionero, camión o viaje es de la empresa que sube el
// legajo. Lo arma el container con las tablas de los otros módulos, así
// documentos no depende de ellos.
export type VerificadorDeEntidades = {
    esDeLaEmpresa: (empresa: number, entityType: DocumentEntityType, entityId: number) => Promise<boolean>;
};

export type DocumentsServiceDeps = {
    repository: DocumentsRepository;
    storage: DocumentStorage;
    reader: OcrReader;
    logger: DocumentsLogger;
    entidades: VerificadorDeEntidades;
};

const esAdmin = (quien: Solicitante) => quien.role === "admin";

const newPublicId = () =>
    `doc_${randomUUID().replace(/-/g, "").slice(0, 16)}`;

const describe = (error: unknown) =>
    error instanceof Error ? error.message : String(error);

function toSummary(batch: DocumentBatchRow) {
    const documentos = batch.ocrResult?.documentos ?? [];
    const review = effectiveReview(batch.validation, batch.reviewStatus);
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
        semaforo: batch.validation?.semaforo ?? null,
        semaforoEfectivo: review.semaforoEfectivo,
        apto: review.apto,
        puedeEmitirQr: review.puedeEmitirQr,
        reviewStatus: batch.reviewStatus,
        reviewedBy: batch.reviewedBy,
        reviewedAt: batch.reviewedAt,
        reviewReason: batch.reviewReason,
        error: batch.error,
        createdAt: batch.createdAt,
        processedAt: batch.processedAt
    };
}

export function createDocumentsService({
    repository,
    storage,
    reader,
    logger,
    entidades
}: DocumentsServiceDeps) {
    // Un legajo ajeno se responde igual que uno inexistente: no se confirma
    // que exista algo que no es de quien pregunta.
    const exigirAcceso = async (publicId: string, quien: Solicitante) => {
        const batch = await repository.findByPublicId(publicId);
        if (!batch || (!esAdmin(quien) && batch.uploadedBy !== quien.id)) {
            throw new NotFound("Carga de documentos no encontrada");
        }
    };

    const upload = async ({
        uploadedBy,
        files,
        entityType,
        entityId,
        referencia,
        quien
    }: {
        uploadedBy: number;
        files: UploadFile[];
        entityType: DocumentEntityType;
        entityId?: number;
        referencia: string | null;
        quien: Solicitante;
    }) => {
        if (files.length === 0) {
            throw new BadRequest("Se requiere al menos un archivo");
        }
        if (entityId && !esAdmin(quien) && !(await entidades.esDeLaEmpresa(quien.id, entityType, entityId))) {
            throw new NotFound("Ese camionero, camión o viaje no es de tu empresa");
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

    const list = async (query: DocumentListQuery, quien: Solicitante) => {
        const { items, total } = await repository.list({ ...query, uploadedBy: esAdmin(quien) ? undefined : quien.id });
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
            validation: batch.validation,
            documentos,
            files: batch.files.map((file, index) => ({
                index,
                name: file.name,
                mimeType: file.mimeType,
                size: file.size
            }))
        };
    };

    const validate = async (
        publicId: string,
        context: DocumentValidationContext
    ) => {
        const batch = await repository.findByPublicId(publicId);
        if (!batch) throw new NotFound("Carga de documentos no encontrada");

        const referenceDate = context.fechaViaje?.trim() || todayInArgentina();
        if (batch.status !== documentBatchStatuses.done || !batch.ocrResult) {
            return pendingValidation(referenceDate);
        }

        const cpe = batch.ocrResult.documentos.find(
            (doc) => doc.tipo === "cpe"
        );
        const cpeData = cpe?.tipo === "cpe" ? cpe.datos : null;
        const duplicateByNumber = await repository.existsCpeByNumber(
            batch.id,
            cpeData?.numero_cpe ?? null
        );
        const duplicateByCtg =
            !duplicateByNumber &&
            (await repository.existsCpeByCtg(
                batch.id,
                cpeData?.ctg ?? null
            ));

        const validation = validateDocuments({
            result: batch.ocrResult,
            context,
            referenceDate,
            cpeDuplicada: duplicateByNumber || duplicateByCtg
        });

        await repository.updateBatch(batch.id, { validation });
        return validation;
    };

    const review = async (
        publicId: string,
        reviewedBy: number,
        input: {
            decision: "aprobado" | "rechazado";
            motivo: string | null;
            documentoId?: number;
        }
    ) => {
        const batch = await repository.findByPublicId(publicId);
        if (!batch) throw new NotFound("Carga de documentos no encontrada");
        if (batch.status !== documentBatchStatuses.done) {
            throw new BadRequest(
                "La carga todavía se está procesando; esperá a que termine"
            );
        }

        if (input.decision === "rechazado" && !input.motivo) {
            throw new BadRequest("Indicá el motivo del rechazo");
        }

        if (input.decision === "aprobado" && !batch.validation) {
            throw new BadRequest(
                "Primero validá el legajo con POST /documents/:id/validate"
            );
        }

        if (
            input.decision === "aprobado" &&
            batch.validation?.semaforo === "rojo"
        ) {
            throw new BadRequest(
                "No se puede aprobar un legajo en rojo: corregí el documento y volvé a validar"
            );
        }

        const current = await repository.listDocuments(batch.id);
        if (current.length === 0) {
            throw new BadRequest("La carga no tiene documentos para revisar");
        }

        if (
            input.documentoId &&
            !current.some((doc) => doc.id === input.documentoId)
        ) {
            throw new NotFound("Documento no encontrado en la carga");
        }

        await repository.reviewDocuments(
            batch.id,
            input.documentoId ?? null,
            {
                estado: input.decision,
                revisadoPor: reviewedBy,
                revisadoAt: new Date(),
                reviewReason: input.motivo
            }
        );

        const updated = await repository.listDocuments(batch.id);
        const reviewStatus = computeReviewStatus(updated);
        const reviewedAt = new Date();
        await repository.updateBatch(batch.id, {
            reviewStatus,
            reviewedBy,
            reviewedAt,
            reviewReason: input.motivo
        });

        return getOne(publicId);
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
                validation: null,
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

    // El último legajo de cada entidad decide su semáforo: uno viejo
    // rechazado no pesa si después se subió uno en regla.
    const ultimoLegajoPorEntidad = async (entityType: DocumentEntityType, entityIds: number[]) => {
        const lotes = await repository.listByEntities(entityType, entityIds);
        const ultimos = new Map<number, ReturnType<typeof toSummary>>();
        for (const lote of lotes) {
            if (lote.entityId !== null && !ultimos.has(lote.entityId)) ultimos.set(lote.entityId, toSummary(lote));
        }
        return ultimos;
    };

    return {
        exigirAcceso,
        upload,
        list,
        ultimoLegajoPorEntidad,
        getOne,
        getFile,
        validate,
        review,
        processQueued
    };
}

export type DocumentsService = ReturnType<typeof createDocumentsService>;
