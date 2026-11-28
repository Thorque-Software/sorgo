import { pgTable, pgEnum, integer, varchar, text, date, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { instante } from "../../db/columns";
import { choferesTable } from "../chofer/chofer.schema";
import { vehiculosTable } from "../vehiculo/vehiculo.schema";
import { viajesTable } from "../viaje/viaje.schema";

export const documentoTipoEnum = pgEnum("documento_tipo", [
    "dni",
    "licencia_conducir",
    "linti",
    "art",
    "cedula_tractor",
    "cedula_acoplado",
    "rto_vtv",
    "seguro_automotor",
    "ruta",
    "cpe"
]);

// "Falta" no es un estado: es la ausencia de fila para ese tipo.
export const documentoEstadoEnum = pgEnum("documento_estado", [
    "pendiente",
    "vigente",
    "por_vencer",
    "vencido",
    "rechazado"
]);

// Un documento es de un chofer, de un vehículo o de un viaje, nunca de más
// de uno: el CHECK lo garantiza en la base y no depende del service.
export const documentosTable = pgTable(
    "documentos",
    {
        id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
        tipo: documentoTipoEnum("tipo").notNull(),
        estado: documentoEstadoEnum("estado").notNull().default("pendiente"),
        archivo: varchar("archivo", { length: 255 }).notNull(),
        vencimiento: date("vencimiento"),
        motivoRechazo: text("motivo_rechazo"),
        chofer: integer("chofer").references(() => choferesTable.id),
        vehiculo: integer("vehiculo").references(() => vehiculosTable.id),
        viaje: integer("viaje").references(() => viajesTable.id),
        createdAt: instante("created_at").notNull().defaultNow()
    },
    (table) => [
        check(
            "documentos_un_solo_dueno",
            sql`num_nonnulls(${table.chofer}, ${table.vehiculo}, ${table.viaje}) = 1`
        )
    ]
);
