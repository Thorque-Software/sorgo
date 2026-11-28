import {
    and,
    count,
    desc,
    eq,
    inArray,
    isNull,
    lt,
    ne,
    sql
} from "drizzle-orm";
import { Database } from "../../db/client";
import {
    documentBatchesTable,
    documentBatchStatuses,
    documentsTable,
    type DocumentBatchRow,
    type DocumentBatchStatus,
    type DocumentState,
    type NewDocument,
    type NewDocumentBatch
} from "./documents.schema";
import type { DocumentListQuery } from "./documents.validator";

export type DocumentsRepositoryDeps = {
    db: Database;
};

export function createDocumentsRepository({ db }: DocumentsRepositoryDeps) {
    const createBatch = async (
        values: NewDocumentBatch
    ): Promise<DocumentBatchRow> => {
        const [row] = await db
            .insert(documentBatchesTable)
            .values(values)
            .returning();
        return row;
    };

    const findByPublicId = async (
        publicId: string
    ): Promise<DocumentBatchRow | null> => {
        const [row] = await db
            .select()
            .from(documentBatchesTable)
            .where(
                and(
                    eq(documentBatchesTable.publicId, publicId),
                    isNull(documentBatchesTable.deletedAt)
                )
            )
            .limit(1);
        return row ?? null;
    };

    // `uploadedBy` lo pone el controller desde el token, nunca el pedido: un
    // transporte sólo lista los legajos que subió él.
    const whereOf = (query: DocumentListQuery & { uploadedBy?: number }) =>
        and(
            isNull(documentBatchesTable.deletedAt),
            query.uploadedBy ? eq(documentBatchesTable.uploadedBy, query.uploadedBy) : undefined,
            query.status
                ? eq(documentBatchesTable.status, query.status)
                : undefined,
            query.entityType
                ? eq(documentBatchesTable.entityType, query.entityType)
                : undefined,
            query.entityId
                ? eq(documentBatchesTable.entityId, query.entityId)
                : undefined
        );

    const list = async (query: DocumentListQuery & { uploadedBy?: number }) => {
        const where = whereOf(query);
        const [items, [{ total }]] = await Promise.all([
            db
                .select()
                .from(documentBatchesTable)
                .where(where)
                .orderBy(desc(documentBatchesTable.createdAt))
                .limit(query.pageSize)
                .offset((query.page - 1) * query.pageSize),
            db
                .select({ total: count() })
                .from(documentBatchesTable)
                .where(where)
        ]);
        return { items, total };
    };

    const findQueued = (limit: number) => {
        const query = db
            .select({ id: documentBatchesTable.id })
            .from(documentBatchesTable)
            .where(
                and(
                    eq(
                        documentBatchesTable.status,
                        documentBatchStatuses.queue
                    ),
                    isNull(documentBatchesTable.deletedAt)
                )
            )
            .orderBy(documentBatchesTable.createdAt);

        return query.limit(limit);
    };

    // El WHERE sobre el estado hace el claim atómico: si el worker ya la tomó,
    // no devuelve fila.
    const claim = async (id: number): Promise<DocumentBatchRow | null> => {
        const [row] = await db
            .update(documentBatchesTable)
            .set({
                status: documentBatchStatuses.processing,
                updatedAt: new Date()
            })
            .where(
                and(
                    eq(documentBatchesTable.id, id),
                    eq(
                        documentBatchesTable.status,
                        documentBatchStatuses.queue
                    )
                )
            )
            .returning();
        return row ?? null;
    };

    const updateBatch = (
        id: number,
        values: Partial<NewDocumentBatch>
    ) =>
        db
            .update(documentBatchesTable)
            .set({ ...values, updatedAt: new Date() })
            .where(eq(documentBatchesTable.id, id));

    const failBatch = (id: number, error: string) =>
        updateBatch(id, {
            status: documentBatchStatuses.failed,
            error
        });

    const listDocuments = (batchId: number) =>
        db
            .select()
            .from(documentsTable)
            .where(eq(documentsTable.batchId, batchId))
            .orderBy(documentsTable.pagina, documentsTable.id);

    const replaceDocuments = async (
        batchId: number,
        docs: Array<Omit<NewDocument, "batchId">>
    ) =>
        db.transaction(async (tx) => {
            await tx
                .delete(documentsTable)
                .where(eq(documentsTable.batchId, batchId));

            if (docs.length === 0) return;
            await tx
                .insert(documentsTable)
                .values(docs.map((doc) => ({ ...doc, batchId })));
        });

    const reviewDocuments = (
        batchId: number,
        documentId: number | null,
        values: {
            estado: DocumentState;
            revisadoPor: number;
            revisadoAt: Date;
            reviewReason: string | null;
        }
    ) =>
        db
            .update(documentsTable)
            .set({ ...values, updatedAt: new Date() })
            .where(
                and(
                    eq(documentsTable.batchId, batchId),
                    documentId
                        ? eq(documentsTable.id, documentId)
                        : undefined
                )
            )
            .returning();

    const existsCpeByNumber = async (
        batchId: number,
        numeroCpe: string | null
    ) => {
        if (!numeroCpe) return false;
        const [row] = await db
            .select({ id: documentsTable.id })
            .from(documentsTable)
            .where(
                and(
                    eq(documentsTable.tipo, "cpe"),
                    ne(documentsTable.batchId, batchId),
                    sql`${documentsTable.datos}->>'numero_cpe' = ${numeroCpe}`
                )
            )
            .limit(1);
        return Boolean(row);
    };

    const existsCpeByCtg = async (batchId: number, ctg: string | null) => {
        if (!ctg) return false;
        const [row] = await db
            .select({ id: documentsTable.id })
            .from(documentsTable)
            .where(
                and(
                    eq(documentsTable.tipo, "cpe"),
                    ne(documentsTable.batchId, batchId),
                    sql`${documentsTable.datos}->>'ctg' = ${ctg}`
                )
            )
            .limit(1);
        return Boolean(row);
    };

    const failStale = (
        status: DocumentBatchStatus,
        olderThan: Date,
        error: string
    ) =>
        db
            .update(documentBatchesTable)
            .set({
                status: documentBatchStatuses.failed,
                error,
                updatedAt: new Date()
            })
            .where(
                and(
                    eq(documentBatchesTable.status, status),
                    lt(documentBatchesTable.updatedAt, olderThan)
                )
            )
            .returning({ id: documentBatchesTable.id });

    // Los legajos de varios camioneros o camiones de una vez, el más nuevo
    // primero: el que manda es el último que se subió.
    const listByEntities = async (entityType: DocumentBatchRow["entityType"], entityIds: number[]) => {
        if (entityIds.length === 0) return [];
        return db
            .select()
            .from(documentBatchesTable)
            .where(
                and(
                    eq(documentBatchesTable.entityType, entityType),
                    inArray(documentBatchesTable.entityId, entityIds),
                    isNull(documentBatchesTable.deletedAt)
                )
            )
            .orderBy(desc(documentBatchesTable.createdAt));
    };

    return {
        createBatch,
        findByPublicId,
        list,
        listByEntities,
        findQueued,
        claim,
        updateBatch,
        failBatch,
        listDocuments,
        replaceDocuments,
        reviewDocuments,
        existsCpeByNumber,
        existsCpeByCtg,
        failStale
    };
}

export type DocumentsRepository = ReturnType<typeof createDocumentsRepository>;
