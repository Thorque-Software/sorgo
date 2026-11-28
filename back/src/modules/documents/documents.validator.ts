import { z } from "zod";
import {
    documentBatchStatuses,
    documentEntityTypes,
    type DocumentBatchStatus,
    type DocumentEntityType
} from "./documents.schema";

const status = z.enum(
    Object.values(documentBatchStatuses) as [
        DocumentBatchStatus,
        ...DocumentBatchStatus[]
    ]
);

const entityType = z.enum(
    Object.values(documentEntityTypes) as [
        DocumentEntityType,
        ...DocumentEntityType[]
    ]
);

const optionalId = z.preprocess(
    (value) => (value === "" || value == null ? undefined : value),
    z.coerce.number().int().positive().optional()
);

const optionalText = z.preprocess(
    (value) => (value === "" || value == null ? null : value),
    z.string().trim().max(255).nullable()
);

export const documentsValidator = {
    upload: z.object({
        entityType: entityType.default(documentEntityTypes.legajo),
        entityId: optionalId,
        referencia: optionalText
    }),
    list: z.object({
        status: status.optional(),
        entityType: entityType.optional(),
        entityId: optionalId,
        page: z.coerce.number().int().positive().default(1),
        pageSize: z.coerce.number().int().positive().max(100).default(20)
    }),
    publicId: z.object({ id: z.string().trim().min(1) }),
    file: z.object({
        id: z.string().trim().min(1),
        index: z.coerce.number().int().nonnegative()
    })
};

export type DocumentUploadBody = z.infer<typeof documentsValidator.upload>;
export type DocumentListQuery = z.infer<typeof documentsValidator.list>;
