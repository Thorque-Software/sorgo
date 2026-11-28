import { z } from "zod";

const hora = z.string().regex(/^\d{2}:\d{2}$/, "La hora va como HH:MM");
const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha va como AAAA-MM-DD");

export const fechaValidator = z.object({ fecha });

export const configuracionDiaValidator = z
    .object({
        habilitado: z.boolean(),
        apertura: hora,
        cierre: hora,
        cupoMaximo: z.number().int().positive(),
        darsenas: z.array(z.number().int().positive()).min(1)
    })
    .partial();

export const turnoManualValidator = z.object({
    cpe: z.string(),
    chofer: z.string().min(1),
    patente: z.string().min(1),
    grano: z.enum(["Sorgo", "Soja", "Maiz", "Trigo"]),
    ocrHabilitado: z.boolean(),
    fechaCPE: fecha,
    horaSalidaCPE: hora,
    etaMinutos: z.number().int().min(0)
});

export const reprogramarValidator = z.object({ minutos: z.number().int().positive().default(60) });

export const turnoIdValidator = z.object({ turnoId: z.string().min(1) });

export const ingresoValidator = z.object({ codigo: z.string().min(1) });
