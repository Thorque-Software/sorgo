import type { Database } from "../../db/client";
import type { OcrReader } from "../../lib/ocr";
import type { DocumentStorage } from "../../lib/storage/types";
import { createDocumentsController } from "./documents.controller";
import { createDocumentsQueue } from "./documents.queue";
import { createDocumentsRepository } from "./documents.repository";
import { createDocumentsRoutes } from "./documents.routes";
import {
    createDocumentsService,
    type DocumentsLogger,
    type VerificadorDeEntidades
} from "./documents.service";

export type { DocumentsService, Solicitante, VerificadorDeEntidades } from "./documents.service";
export type { DocumentsRepository } from "./documents.repository";
export type { DocumentsQueue } from "./documents.queue";
export type { DocumentReviewStatus } from "./documents.schema";
export type {
    CheckSeverity,
    DocumentValidationContext,
    DocumentValidationResult,
    Semaforo,
    ValidationCheck
} from "./documents.types";
export { pendingValidation, validateDocuments } from "./documents.validation";
export { computeReviewStatus, effectiveReview } from "./documents.review";

export type DocumentsModuleDeps = {
    db: Database;
    reader: OcrReader;
    storage: DocumentStorage;
    entidades: VerificadorDeEntidades;
    logger?: DocumentsLogger;
};

export function createDocumentsModule({
    db,
    reader,
    storage,
    entidades,
    logger = console
}: DocumentsModuleDeps) {
    const repository = createDocumentsRepository({ db });
    const service = createDocumentsService({
        repository,
        storage,
        reader,
        logger,
        entidades
    });
    const controller = createDocumentsController({ service });
    const router = createDocumentsRoutes(controller);
    const queue = createDocumentsQueue({ repository, service, logger });
    queue.start();

    return { service, repository, router, queue };
}

export type DocumentsModule = ReturnType<typeof createDocumentsModule>;
