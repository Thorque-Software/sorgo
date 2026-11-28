import { and, asc, count, eq, inArray, isNull, sql } from "drizzle-orm";
import { Database, Tx } from "../../db/client";
import { viajesTable, viajeDestinosTable } from "../viaje/viaje.schema";
import { vehiculosTable } from "../vehiculo/vehiculo.schema";
import { choferesTable } from "../chofer/chofer.schema";
import { silosTable } from "../turnero/silo.schema";
import { turnosTable } from "../turnero/turno.schema";

export type TransporteRepositoryDeps = {
    db: Database;
};

// Todas las consultas van filtradas por la cuenta del transporte: una
// empresa nunca cuenta ni carga sobre datos de otra.
export function createTransporteRepository({ db }: TransporteRepositoryDeps) {
    const deLaEmpresa = (user: number) => and(eq(viajesTable.user, user), isNull(viajesTable.deletedAt));

    const contarViajesPorEstado = (user: number) =>
        db.select({ estado: viajesTable.estado, total: count() }).from(viajesTable).where(deLaEmpresa(user)).groupBy(viajesTable.estado);

    // "Hoy" es el día de Argentina, no el del servidor.
    const contarSalidasDelDia = async (user: number, fecha: string) => {
        const [fila] = await db
            .select({ total: count() })
            .from(viajesTable)
            .where(and(deLaEmpresa(user), sql`(${viajesTable.salidaPrevista} at time zone 'America/Argentina/Buenos_Aires')::date = ${fecha}`));
        return fila.total;
    };

    const contarTurnosDelDia = (user: number, fecha: string) =>
        db
            .select({ estado: turnosTable.estado, total: count() })
            .from(turnosTable)
            .innerJoin(viajeDestinosTable, eq(turnosTable.viajeDestino, viajeDestinosTable.id))
            .innerJoin(viajesTable, eq(viajeDestinosTable.viaje, viajesTable.id))
            .where(and(deLaEmpresa(user), eq(turnosTable.fecha, fecha)))
            .groupBy(turnosTable.estado);

    const findVehiculos = (user: number) =>
        db
            .select({ id: vehiculosTable.id, patenteTractor: vehiculosTable.patenteTractor, patenteAcoplado: vehiculosTable.patenteAcoplado })
            .from(vehiculosTable)
            .where(and(eq(vehiculosTable.user, user), isNull(vehiculosTable.deletedAt)))
            .orderBy(asc(vehiculosTable.patenteTractor));

    const findSilos = () =>
        db.select({ id: silosTable.id, nombre: silosTable.nombre, lat: silosTable.lat, lon: silosTable.lon }).from(silosTable).orderBy(asc(silosTable.nombre));

    const esChoferDeLaEmpresa = async (user: number, id: number) => {
        const filas = await db
            .select({ id: choferesTable.id })
            .from(choferesTable)
            .where(and(eq(choferesTable.id, id), eq(choferesTable.user, user), isNull(choferesTable.deletedAt)))
            .limit(1);
        return filas.length > 0;
    };

    const esVehiculoDeLaEmpresa = async (user: number, id: number) => {
        const filas = await db
            .select({ id: vehiculosTable.id })
            .from(vehiculosTable)
            .where(and(eq(vehiculosTable.id, id), eq(vehiculosTable.user, user), isNull(vehiculosTable.deletedAt)))
            .limit(1);
        return filas.length > 0;
    };

    const findSilosPorId = (ids: number[]) =>
        db.select({ id: silosTable.id, nombre: silosTable.nombre, lat: silosTable.lat, lon: silosTable.lon }).from(silosTable).where(inArray(silosTable.id, ids));

    const insertarViaje = async (valores: typeof viajesTable.$inferInsert, tx: Tx) => {
        const [viaje] = await tx.insert(viajesTable).values(valores).returning({ id: viajesTable.id });
        return viaje;
    };

    const insertarDestinos = (valores: (typeof viajeDestinosTable.$inferInsert)[], tx: Tx) => tx.insert(viajeDestinosTable).values(valores);

    return {
        contarViajesPorEstado,
        contarSalidasDelDia,
        contarTurnosDelDia,
        findVehiculos,
        findSilos,
        esChoferDeLaEmpresa,
        esVehiculoDeLaEmpresa,
        findSilosPorId,
        insertarViaje,
        insertarDestinos
    };
}

export type TransporteRepository = ReturnType<typeof createTransporteRepository>;
