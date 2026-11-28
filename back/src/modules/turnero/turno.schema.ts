import { pgTable, pgEnum, integer, varchar, jsonb } from "drizzle-orm/pg-core";
import { silosTable, granoEnum } from "./silo.schema";
import { viajeDestinosTable } from "../viaje/viaje.schema";
import { instante } from "../../db/columns";
import type { MovimientoTurno } from "./turnero.types";

export const turnoEstadoEnum = pgEnum("turno_estado", ["ASIGNADO", "INGRESADO"]);

// Una fila por turno tal como lo arma el motor. `viajeDestino` liga el turno a
// la parada del viaje; queda nulo para los turnos que la portería carga a mano.
export const turnosTable = pgTable("turnos", {
    turnoId: varchar("turno_id", { length: 40 }).primaryKey(),
    silo: integer("silo")
        .notNull()
        .references(() => silosTable.id, { onDelete: "cascade" }),
    viajeDestino: integer("viaje_destino")
        .unique()
        .references(() => viajeDestinosTable.id, { onDelete: "set null" }),
    cpe: varchar("cpe", { length: 11 }).notNull(),
    chofer: varchar("chofer", { length: 120 }).notNull(),
    patente: varchar("patente", { length: 20 }).notNull(),
    grano: granoEnum("grano").notNull(),
    fecha: varchar("fecha", { length: 10 }).notNull(),
    fechaSalidaCpe: varchar("fecha_salida_cpe", { length: 10 }).notNull(),
    horaSalidaCpe: varchar("hora_salida_cpe", { length: 5 }).notNull(),
    slotInicio: varchar("slot_inicio", { length: 5 }).notNull(),
    slotFin: varchar("slot_fin", { length: 5 }).notNull(),
    darsena: integer("darsena").notNull(),
    qrToken: varchar("qr_token", { length: 60 }).notNull().unique(),
    estado: turnoEstadoEnum("estado").notNull().default("ASIGNADO"),
    etaMinutos: integer("eta_minutos").notNull(),
    horaLlegadaEstimada: varchar("hora_llegada_estimada", { length: 5 }).notNull(),
    diaLlegada: integer("dia_llegada").notNull(),
    reprogramaciones: integer("reprogramaciones").notNull().default(0),
    historial: jsonb("historial").$type<MovimientoTurno[]>().notNull().default([]),
    createdAt: instante("created_at").notNull().defaultNow()
});
