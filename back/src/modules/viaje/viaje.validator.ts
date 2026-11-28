import { z } from "zod";

export const avanzarValidator = z.object({ paso: z.string().min(1) });

export const viajeIdValidator = z.object({ id: z.coerce.number().int().positive() });
