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

const isNil = (value: unknown): value is null | undefined =>
    value === null || value === undefined;

const optionalId = z.preprocess(
    (value) => (value === "" || isNil(value) ? undefined : value),
    z.coerce.number().int().positive().optional()
);

const optionalText = z.preprocess(
    (value) => (value === "" || isNil(value) ? null : value),
    z.string().trim().max(255).nullable()
);

const contextText = z.preprocess(
    (value) => (value === "" || isNil(value) ? undefined : value),
    z.string().trim().max(255).optional()
);

const contextNumber = z.preprocess(
    (value) => (value === "" || isNil(value) ? undefined : value),
    z.coerce.number().nonnegative().optional()
);

const reviewReason = z
    .preprocess(
        (value) => (value === "" || isNil(value) ? null : value),
        z.string().trim().max(500).nullable().optional()
    )
    .transform((value) => value ?? null);

const validationContext = z.object({
    fechaViaje: contextText,
    driver: z
        .object({
            nombre: contextText,
            apellido: contextText,
            dni: contextText,
            cuit: contextText,
            licenciaNumero: contextText,
            licenciaClase: contextText
        })
        .optional(),
    vehicle: z
        .object({
            dominio: contextText,
            dominioAcoplado: contextText,
            tipo: z.enum(["rigido", "articulado"]).optional(),
            chasis: contextText,
            requiereCedulaAcoplado: z.boolean().optional()
        })
        .optional(),
    trip: z
        .object({
            plantaCodigo: contextText,
            numeroTurno: contextText,
            campania: contextText,
            especie: contextText,
            pesoBrutoKg: contextNumber,
            pesoTaraKg: contextNumber,
            pesoNetoKg: contextNumber
        })
        .optional(),
    carrier: z
        .object({
            nombre: contextText,
            cuit: contextText
        })
        .optional()
});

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
    }),
    validation: validationContext,
    review: z.object({
        decision: z.enum(["aprobado", "rechazado"]),
        motivo: reviewReason,
        documentoId: optionalId
    })
};

export type DocumentUploadBody = z.infer<typeof documentsValidator.upload>;
export type DocumentListQuery = z.infer<typeof documentsValidator.list>;
export type DocumentValidationInput = z.infer<typeof validationContext>;
