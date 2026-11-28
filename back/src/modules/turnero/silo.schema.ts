import { pgTable, pgEnum, integer, varchar, doublePrecision, boolean, jsonb, primaryKey } from "drizzle-orm/pg-core";
import { usersTable } from "../user/user.schema";
import type { Grano } from "./turnero.types";

export const granoEnum = pgEnum("grano", ["Sorgo", "Soja", "Maiz", "Trigo"]);

// `codigo` es el identificador que usa el motor del turnero (siloId). `cuenta`
// es el login de la portería que opera ese silo.
export const silosTable = pgTable("silos", {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    codigo: varchar("codigo", { length: 60 }).notNull().unique(),
    nombre: varchar("nombre", { length: 120 }).notNull(),
    lat: doublePrecision("lat").notNull(),
    lon: doublePrecision("lon").notNull(),
    duracionMinutos: integer("duracion_minutos").notNull().default(30),
    // Kilos de grano: cuánto entra en el silo y cuánto hay hoy. El stock sube
    // cada vez que un camión termina de descargar acá.
    capacidadKg: integer("capacidad_kg").notNull().default(5_000_000),
    stockKg: integer("stock_kg").notNull().default(0),
    darsenasPorGrano: jsonb("darsenas_por_grano").$type<Partial<Record<Grano, number[]>>>(),
    cuenta: integer("cuenta").unique().references(() => usersTable.id)
});

// Fechas y horas como texto ("2026-11-28", "08:00"): es el formato con el
// que trabaja el motor del turnero, siempre en hora de Argentina.
export const siloDiasTable = pgTable(
    "silo_dias",
    {
        silo: integer("silo")
            .notNull()
            .references(() => silosTable.id, { onDelete: "cascade" }),
        fecha: varchar("fecha", { length: 10 }).notNull(),
        habilitado: boolean("habilitado").notNull(),
        apertura: varchar("apertura", { length: 5 }).notNull(),
        cierre: varchar("cierre", { length: 5 }).notNull(),
        cupoMaximo: integer("cupo_maximo").notNull(),
        darsenas: jsonb("darsenas").$type<number[]>().notNull()
    },
    (table) => [primaryKey({ columns: [table.silo, table.fecha] })]
);
