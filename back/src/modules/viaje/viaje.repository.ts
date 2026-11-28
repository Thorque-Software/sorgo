import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { Database } from "../../db/client";
import { viajesTable, viajeDestinosTable } from "./viaje.schema";
import { choferesTable } from "../chofer/chofer.schema";
import { vehiculosTable } from "../vehiculo/vehiculo.schema";

export type ViajeRepositoryDeps = {
    db: Database;
};

export function createViajeRepository({ db }: ViajeRepositoryDeps) {
    // Un camionero puede tener varios viajes pendientes: primero el que ya
    // está en curso, después el próximo en salir.
    const findViajeActivoDeCuenta = async (cuenta: number) => {
        const [fila] = await db
            .select({
                viaje: viajesTable,
                vehiculo: {
                    patenteTractor: vehiculosTable.patenteTractor,
                    patenteAcoplado: vehiculosTable.patenteAcoplado
                }
            })
            .from(viajesTable)
            .innerJoin(choferesTable, eq(viajesTable.chofer, choferesTable.id))
            .innerJoin(vehiculosTable, eq(viajesTable.vehiculo, vehiculosTable.id))
            .where(
                and(
                    eq(choferesTable.cuenta, cuenta),
                    inArray(viajesTable.estado, ["planificado", "en_curso"]),
                    isNull(viajesTable.deletedAt)
                )
            )
            .orderBy(desc(sql`${viajesTable.estado} = 'en_curso'`), asc(viajesTable.salidaPrevista))
            .limit(1);

        return fila;
    };

    const findDestinos = (viaje: number) =>
        db
            .select()
            .from(viajeDestinosTable)
            .where(eq(viajeDestinosTable.viaje, viaje))
            .orderBy(asc(viajeDestinosTable.orden));

    return { findViajeActivoDeCuenta, findDestinos };
}

export type ViajeRepository = ReturnType<typeof createViajeRepository>;
export type ViajeActivo = NonNullable<Awaited<ReturnType<ViajeRepository["findViajeActivoDeCuenta"]>>>;
export type ViajeDestino = Awaited<ReturnType<ViajeRepository["findDestinos"]>>[number];
