import { z } from "zod";

export const avanzarValidator = z.object({ paso: z.string().min(1) });
