import { z } from "zod";
import { ACOPIOS } from "./transporte.acopios";

const acopioIds = ACOPIOS.map((acopio) => acopio.id) as [string, ...string[]];

export const crearViajeValidator = z.object({
    chofer: z.number().int().positive(),
    vehiculo: z.number().int().positive(),
    origen: z.enum(acopioIds),
    // En el orden en que el camión los va a visitar.
    destinos: z
        .array(z.number().int().positive())
        .min(1, "El viaje necesita al menos un destino")
        .refine((ids) => new Set(ids).size === ids.length, "Un silo no puede repetirse en el mismo viaje"),
    salidaPrevista: z.coerce.date(),
    ctg: z.string().regex(/^\d{11}$/, "El CTG tiene 11 dígitos"),
    grano: z.enum(["Sorgo", "Soja", "Maiz", "Trigo"])
});

export type CrearViajeInput = z.infer<typeof crearViajeValidator>;
