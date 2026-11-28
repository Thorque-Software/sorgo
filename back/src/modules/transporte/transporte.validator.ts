import { z } from "zod";
import { ACOPIOS } from "./transporte.acopios";

const acopioIds = ACOPIOS.map((acopio) => acopio.id) as [string, ...string[]];

export const crearViajeValidator = z.object({
    chofer: z.number().int().positive(),
    vehiculo: z.number().int().positive(),
    origen: z.enum(acopioIds),
    // En el orden en que el camión los va a visitar, con los kilos que baja en cada uno.
    destinos: z
        .array(z.object({ silo: z.number().int().positive(), kg: z.number().int().positive().max(60_000, "Un camión no lleva más de 60.000 kg") }))
        .min(1, "El viaje necesita al menos un destino")
        .refine((destinos) => new Set(destinos.map((d) => d.silo)).size === destinos.length, "Un silo no puede repetirse en el mismo viaje")
        .refine((destinos) => destinos.reduce((total, d) => total + d.kg, 0) <= 60_000, "La carga total del viaje no puede pasar los 60.000 kg"),
    salidaPrevista: z.coerce.date(),
    ctg: z.string().regex(/^\d{11}$/, "El CTG tiene 11 dígitos"),
    grano: z.enum(["Sorgo", "Soja", "Maiz", "Trigo"])
});

export type CrearViajeInput = z.infer<typeof crearViajeValidator>;
