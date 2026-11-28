import {
    pgTable,
    pgEnum,
    integer,
    varchar,
    doublePrecision,
    primaryKey,
    unique
} from "drizzle-orm/pg-core";
import { usersTable } from "../user/user.schema";
import { choferesTable } from "../chofer/chofer.schema";
import { vehiculosTable } from "../vehiculo/vehiculo.schema";
import { instante } from "../../db/columns";
import { granoEnum, silosTable } from "../turnero/silo.schema";

export const viajeEstadoEnum = pgEnum("viaje_estado", [
    "planificado",
    "en_curso",
    "finalizado",
    "cancelado"
]);

// Distancia, duración y demora por tránsito del viaje completo quedan
// nulas hasta que se calcula la ruta con TomTom.
export const viajesTable = pgTable(
    "viajes",
    {
        id: integer("id").generatedAlwaysAsIdentity().unique(),
        user: integer("user").notNull().references(() => usersTable.id),
        chofer: integer("chofer").notNull().references(() => choferesTable.id),
        vehiculo: integer("vehiculo").notNull().references(() => vehiculosTable.id),
        ctg: varchar("ctg", { length: 11 }),
        grano: granoEnum("grano").notNull().default("Sorgo"),
        estado: viajeEstadoEnum("estado").notNull().default("planificado"),
        origenNombre: varchar("origen_nombre", { length: 120 }).notNull(),
        origenLat: doublePrecision("origen_lat").notNull(),
        origenLon: doublePrecision("origen_lon").notNull(),
        salidaPrevista: instante("salida_prevista").notNull(),
        salidaReal: instante("salida_real"),
        distanciaMetros: integer("distancia_metros"),
        duracionSegundos: integer("duracion_segundos"),
        demoraTransitoSegundos: integer("demora_transito_segundos"),
        createdAt: instante("created_at").notNull().defaultNow(),
        deletedAt: instante("deleted_at")
    },
    (table) => [primaryKey({ columns: [table.id, table.user] })]
);

// El camionero avanza cada parada en orden: en camino → llegó → completada.
// "pendiente" es una parada a la que todavía no salió.
export const destinoEstadoEnum = pgEnum("destino_estado", ["pendiente", "en_camino", "llegado", "completado"]);

// Cada destino guarda el tramo que llega a él desde la parada anterior
// (origen → 1, 1 → 2, ...), igual que los `legs` de TomTom.
export const viajeDestinosTable = pgTable(
    "viaje_destinos",
    {
        id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
        viaje: integer("viaje")
            .notNull()
            .references(() => viajesTable.id, { onDelete: "cascade" }),
        orden: integer("orden").notNull(),
        nombre: varchar("nombre", { length: 120 }).notNull(),
        lat: doublePrecision("lat").notNull(),
        lon: doublePrecision("lon").notNull(),
        // Si el destino es un silo con turnero, el camión necesita turno ahí.
        silo: integer("silo").references(() => silosTable.id),
        // Cuánto grano baja el camión en esta parada. Un viaje con varias
        // paradas reparte la carga entre ellas.
        kgADescargar: integer("kg_a_descargar"),
        distanciaMetros: integer("distancia_metros"),
        duracionSegundos: integer("duracion_segundos"),
        demoraTransitoSegundos: integer("demora_transito_segundos"),
        llegadaEstimada: instante("llegada_estimada"),
        estado: destinoEstadoEnum("estado").notNull().default("pendiente"),
        llegadaReal: instante("llegada_real"),
        completadoEn: instante("completado_en")
    },
    (table) => [unique().on(table.viaje, table.orden)]
);
