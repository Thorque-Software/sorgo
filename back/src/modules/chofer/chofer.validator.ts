import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { createPkSchema } from "bradb";
import { z } from "zod";
import { choferesTable } from "./chofer.schema";

const select = createSelectSchema(choferesTable);

// El alta crea también la cuenta con la que el camionero entra al sistema:
// email y contraseña inicial viajan en el mismo body y el service arma el
// usuario. `user` (la empresa dueña) y `cuenta` (el usuario creado) los pone
// el server, nunca el cliente.
const dni = z.string().regex(/^\d{7,8}$/, "El DNI tiene 7 u 8 dígitos");
const cuit = z.string().regex(/^\d{11}$/, "El CUIT tiene 11 dígitos");
const insert = createInsertSchema(choferesTable, { dni, cuit }).omit({
    user: true,
    cuenta: true,
    deletedAt: true
});
const crear = insert.extend({
    email: z.string().email().toLowerCase(),
    password: z.string().min(8, "La contraseña inicial necesita al menos 8 caracteres")
});
const pk = createPkSchema(choferesTable).pick({ id: true });
const filter = z.object({ user: z.number().int().positive() }).partial();

export type Chofer = z.infer<typeof select>;
export type ChoferInsert = z.infer<typeof insert>;
export type CrearChoferInput = z.infer<typeof crear>;

// Qué datos de la ficha se reemplazan por lo que leyó el OCR del legajo.
const aplicarDelLegajo = z.object({ campos: z.array(z.enum(["nombre", "apellido", "dni", "cuit"])).min(1) });

export const choferValidator = { select, insert, crear, pk, filter, aplicarDelLegajo };
