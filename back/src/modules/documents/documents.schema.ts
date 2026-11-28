import {
    boolean,
    index,
    integer,
    jsonb,
    pgEnum,
    pgTable,
    real,
    serial,
    text,
    timestamp,
    varchar
} from "drizzle-orm/pg-core";
import type { Extraccion, OcrResult, TokenUsage } from "../../lib/ocr";
import type { StoredFile } from "../../lib/storage/types";
import { usersTable } from "../user/user.schema";
import type { DocumentValidationResult } from "./documents.types";

export const documentBatchStatuses = {
    queue: "queue",
    processing: "processing",
    done: "done",
    failed: "failed"
} as const;

export type DocumentBatchStatus =
    (typeof documentBatchStatuses)[keyof typeof documentBatchStatuses];

export const documentBatchStatusEnum = pgEnum(
    "document_batch_status",
    Object.values(documentBatchStatuses) as [
        DocumentBatchStatus,
        ...DocumentBatchStatus[]
    ]
);

export const documentEntityTypes = {
    driver: "driver",
    vehicle: "vehicle",
    trip: "trip",
    carrier: "carrier",
    legajo: "legajo"
} as const;

export type DocumentEntityType =
    (typeof documentEntityTypes)[keyof typeof documentEntityTypes];

export const documentEntityTypeEnum = pgEnum(
    "document_entity_type",
    Object.values(documentEntityTypes) as [
        DocumentEntityType,
        ...DocumentEntityType[]
    ]
);

export const documentStates = {
    detectado: "detectado",
    observado: "observado",
    aprobado: "aprobado",
    rechazado: "rechazado"
} as const;

export type DocumentState =
    (typeof documentStates)[keyof typeof documentStates];

export const documentStateEnum = pgEnum(
    "document_state",
    Object.values(documentStates) as [DocumentState, ...DocumentState[]]
);

export const documentReviewStatuses = {
    pendiente: "pendiente",
    aprobado: "aprobado",
    rechazado: "rechazado"
} as const;

export type DocumentReviewStatus =
    (typeof documentReviewStatuses)[keyof typeof documentReviewStatuses];

export const documentReviewStatusEnum = pgEnum(
    "document_review_status",
    Object.values(documentReviewStatuses) as [
        DocumentReviewStatus,
        ...DocumentReviewStatus[]
    ]
);

/**
 * Una subida de documentos. El OCR corre en cola y el resultado completo
 * queda en `ocrResult`; `documents` baja los documentos detectados a filas
 * consultables para el legajo y la revisión manual.
 */
export const documentBatchesTable = pgTable(
    "document_batches",
    {
        id: serial("id").primaryKey(),
        publicId: varchar("public_id", { length: 32 }).notNull().unique(),
        uploadedBy: integer("uploaded_by")
            .notNull()
            .references(() => usersTable.id),
        entityType: documentEntityTypeEnum("entity_type")
            .notNull()
            .default(documentEntityTypes.legajo),
        entityId: integer("entity_id"),
        referencia: varchar("referencia", { length: 255 }),
        status: documentBatchStatusEnum("status")
            .notNull()
            .default(documentBatchStatuses.queue),
        fileCount: integer("file_count").notNull(),
        pageCount: integer("page_count").notNull(),
        files: jsonb("files").$type<StoredFile[]>().notNull().default([]),
        rawResult: jsonb("raw_result").$type<Extraccion>(),
        ocrResult: jsonb("ocr_result").$type<OcrResult>(),
        validation: jsonb("validation").$type<DocumentValidationResult>(),
        usage: jsonb("usage").$type<TokenUsage>(),
        reviewStatus: documentReviewStatusEnum("review_status")
            .notNull()
            .default(documentReviewStatuses.pendiente),
        reviewedBy: integer("reviewed_by").references(() => usersTable.id),
        reviewedAt: timestamp("reviewed_at", {
            withTimezone: true,
            mode: "date"
        }),
        reviewReason: text("review_reason"),
        error: text("error"),
        processedAt: timestamp("processed_at", {
            withTimezone: true,
            mode: "date"
        }),
        createdAt: timestamp("created_at", {
            withTimezone: true,
            mode: "date"
        })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp("updated_at", {
            withTimezone: true,
            mode: "date"
        })
            .notNull()
            .defaultNow(),
        deletedAt: timestamp("deleted_at", {
            withTimezone: true,
            mode: "date"
        })
    },
    (table) => [
        index("document_batches_queue_idx").on(table.status, table.createdAt),
        index("document_batches_user_idx").on(table.uploadedBy, table.createdAt),
        index("document_batches_entity_idx").on(
            table.entityType,
            table.entityId
        )
    ]
);

export const documentsTable = pgTable(
    "documents",
    {
        id: serial("id").primaryKey(),
        batchId: integer("batch_id")
            .notNull()
            .references(() => documentBatchesTable.id, { onDelete: "cascade" }),
        tipo: varchar("tipo", { length: 30 }).notNull(),
        pagina: integer("pagina").notNull(),
        confianza: real("confianza").notNull(),
        camposIlegibles: jsonb("campos_ilegibles")
            .$type<string[]>()
            .notNull()
            .default([]),
        datos: jsonb("datos").$type<Record<string, unknown>>().notNull(),
        vencido: boolean("vencido"),
        estado: documentStateEnum("estado")
            .notNull()
            .default(documentStates.detectado),
        revisadoPor: integer("revisado_por").references(() => usersTable.id),
        revisadoAt: timestamp("revisado_at", {
            withTimezone: true,
            mode: "date"
        }),
        reviewReason: text("review_reason"),
        createdAt: timestamp("created_at", {
            withTimezone: true,
            mode: "date"
        })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp("updated_at", {
            withTimezone: true,
            mode: "date"
        })
            .notNull()
            .defaultNow()
    },
    (table) => [
        index("documents_batch_idx").on(table.batchId),
        index("documents_tipo_idx").on(table.tipo)
    ]
);

export type DocumentBatchRow = typeof documentBatchesTable.$inferSelect;
export type NewDocumentBatch = typeof documentBatchesTable.$inferInsert;
export type DocumentRow = typeof documentsTable.$inferSelect;
export type NewDocument = typeof documentsTable.$inferInsert;
