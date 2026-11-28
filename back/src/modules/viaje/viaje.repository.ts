import { SQL, and, asc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { Database, Tx } from "../../db/client";
import { viajesTable, viajeDestinosTable } from "./viaje.schema";
import { choferesTable } from "../chofer/chofer.schema";
import { vehiculosTable } from "../vehiculo/vehiculo.schema";

export type ViajeRepositoryDeps = {
    db: Database;
};

// Primero el que está en curso, después los próximos (el más cercano
// arriba) y al final los anteriores (el más reciente arriba).
const ORDEN_DE_LISTA = [
    sql`case ${viajesTable.estado} when 'en_curso' then 0 when 'planificado' then 1 else 2 end`,
    sql`case when ${viajesTable.estado} = 'planificado' then extract(epoch from ${viajesTable.salidaPrevista}) else -extract(epoch from ${viajesTable.salidaPrevista}) end`
];

export function createViajeRepository({ db }: ViajeRepositoryDeps) {
    const filasDeViajes = (...condiciones: (SQL | undefined)[]) =>
        db
            .select({
                viaje: viajesTable,
                chofer: { nombre: choferesTable.nombre, apellido: choferesTable.apellido },
                vehiculo: {
                    patenteTractor: vehiculosTable.patenteTractor,
                    patenteAcoplado: vehiculosTable.patenteAcoplado
                }
            })
            .from(viajesTable)
            .innerJoin(choferesTable, eq(viajesTable.chofer, choferesTable.id))
            .innerJoin(vehiculosTable, eq(viajesTable.vehiculo, vehiculosTable.id))
            .where(and(...condiciones));

    // Cada lectura de viajes pasa por acá: el filtro por cuenta garantiza que
    // un camionero sólo vea los viajes asignados a él, aunque adivine un id.
    const viajesDeCuenta = (cuenta: number, ...condiciones: SQL[]) =>
        filasDeViajes(eq(choferesTable.cuenta, cuenta), isNull(viajesTable.deletedAt), ...condiciones);

    const findViajesDeCuenta = (cuenta: number) => viajesDeCuenta(cuenta).orderBy(...ORDEN_DE_LISTA);

    // El panel del transporte ve los viajes de su empresa (todos o los de un
    // camionero): el dueño es `viajes.user`, no la cuenta del chofer.
    const findViajesDeTransporte = (user: number, chofer?: number) =>
        filasDeViajes(
            eq(viajesTable.user, user),
            isNull(viajesTable.deletedAt),
            chofer ? eq(viajesTable.chofer, chofer) : undefined
        ).orderBy(...ORDEN_DE_LISTA);

    const findViajeDeCuenta = async (cuenta: number, id: number) => {
        const [fila] = await viajesDeCuenta(cuenta, eq(viajesTable.id, id)).limit(1);
        return fila;
    };

    const hayOtroViajeEnCurso = async (cuenta: number, excepto: number) => {
        const filas = await viajesDeCuenta(cuenta, eq(viajesTable.estado, "en_curso"), ne(viajesTable.id, excepto)).limit(1);
        return filas.length > 0;
    };

    const findDestinos = (viaje: number) =>
        db.select().from(viajeDestinosTable).where(eq(viajeDestinosTable.viaje, viaje)).orderBy(asc(viajeDestinosTable.orden));

    const findDestinosDeViajes = async (viajes: number[]) => {
        if (viajes.length === 0) return [];
        return db
            .select()
            .from(viajeDestinosTable)
            .where(inArray(viajeDestinosTable.viaje, viajes))
            .orderBy(asc(viajeDestinosTable.viaje), asc(viajeDestinosTable.orden));
    };

    const iniciarViaje = (id: number, salidaReal: Date, tx?: Tx) =>
        (tx ?? db).update(viajesTable).set({ estado: "en_curso", salidaReal }).where(eq(viajesTable.id, id));

    const finalizarViaje = (id: number, tx?: Tx) =>
        (tx ?? db).update(viajesTable).set({ estado: "finalizado" }).where(eq(viajesTable.id, id));

    const actualizarDestino = (id: number, cambios: Partial<typeof viajeDestinosTable.$inferInsert>, tx?: Tx) =>
        (tx ?? db).update(viajeDestinosTable).set(cambios).where(eq(viajeDestinosTable.id, id));

    return {
        findViajesDeCuenta,
        findViajesDeTransporte,
        findViajeDeCuenta,
        hayOtroViajeEnCurso,
        findDestinos,
        findDestinosDeViajes,
        iniciarViaje,
        finalizarViaje,
        actualizarDestino
    };
}

export type ViajeRepository = ReturnType<typeof createViajeRepository>;
export type ViajeConVehiculo = NonNullable<Awaited<ReturnType<ViajeRepository["findViajeDeCuenta"]>>>;
export type ViajeDestino = Awaited<ReturnType<ViajeRepository["findDestinos"]>>[number];
