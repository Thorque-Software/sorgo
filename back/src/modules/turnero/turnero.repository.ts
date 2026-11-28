import { and, eq, inArray, ne, or, sql } from "drizzle-orm";
import { Database, Tx } from "../../db/client";
import { silosTable, siloDiasTable } from "./silo.schema";
import { turnosTable } from "./turno.schema";
import { viajeDestinosTable, viajesTable } from "../viaje/viaje.schema";
import { choferesTable } from "../chofer/chofer.schema";
import { vehiculosTable } from "../vehiculo/vehiculo.schema";
import type { ConfiguracionDia, EstadoTurnero, Turno } from "./turnero.types";

export type TurneroRepositoryDeps = {
    db: Database;
};

type FilaTurno = typeof turnosTable.$inferSelect;
type Silo = typeof silosTable.$inferSelect;

const aTurno = (fila: FilaTurno, codigoSilo: string): Turno => ({
    turnoId: fila.turnoId,
    cpe: fila.cpe,
    chofer: fila.chofer,
    patente: fila.patente,
    grano: fila.grano,
    siloId: codigoSilo,
    fecha: fila.fecha,
    fechaSalidaCPE: fila.fechaSalidaCpe,
    horaSalidaCPE: fila.horaSalidaCpe,
    slotInicio: fila.slotInicio,
    slotFin: fila.slotFin,
    darsena: fila.darsena,
    qrToken: fila.qrToken,
    estado: fila.estado,
    etaMinutos: fila.etaMinutos,
    horaLlegadaEstimada: fila.horaLlegadaEstimada,
    diaLlegada: fila.diaLlegada,
    reprogramaciones: fila.reprogramaciones,
    historial: fila.historial
});

const aFila = (turno: Turno) => ({
    cpe: turno.cpe,
    chofer: turno.chofer,
    patente: turno.patente,
    grano: turno.grano,
    fecha: turno.fecha,
    fechaSalidaCpe: turno.fechaSalidaCPE,
    horaSalidaCpe: turno.horaSalidaCPE,
    slotInicio: turno.slotInicio,
    slotFin: turno.slotFin,
    darsena: turno.darsena,
    qrToken: turno.qrToken,
    estado: turno.estado,
    etaMinutos: turno.etaMinutos,
    horaLlegadaEstimada: turno.horaLlegadaEstimada,
    diaLlegada: turno.diaLlegada,
    reprogramaciones: turno.reprogramaciones,
    historial: turno.historial
});

export function createTurneroRepository({ db }: TurneroRepositoryDeps) {
    const findSiloDeCuenta = async (cuenta: number) => {
        const [silo] = await db.select().from(silosTable).where(eq(silosTable.cuenta, cuenta)).limit(1);
        return silo;
    };

    // `for update` serializa las operaciones sobre un mismo silo: dos
    // camiones que piden turno a la vez no pueden quedarse con el mismo cupo.
    const bloquearSilo = async (id: number, tx: Tx) => {
        const [silo] = await tx.select().from(silosTable).where(eq(silosTable.id, id)).for("update");
        return silo;
    };

    // Arma el estado con la forma exacta que espera el motor del turnero.
    const cargarEstado = async (silo: Silo, tx?: Tx): Promise<EstadoTurnero> => {
        const conexion = tx ?? db;
        const dias = await conexion.select().from(siloDiasTable).where(eq(siloDiasTable.silo, silo.id));
        const turnos = await conexion.select().from(turnosTable).where(eq(turnosTable.silo, silo.id));

        return {
            configuracion: {
                siloId: silo.codigo,
                nombre: silo.nombre,
                duracionMinutos: silo.duracionMinutos,
                darsenasPorGrano: silo.darsenasPorGrano ?? undefined,
                dias: Object.fromEntries(dias.map(({ fecha, habilitado, apertura, cierre, cupoMaximo, darsenas }) => [
                    fecha,
                    { habilitado, apertura, cierre, cupoMaximo, darsenas }
                ]))
            },
            turnos: turnos.map((fila) => aTurno(fila, silo.codigo))
        };
    };

    const insertarTurno = (turno: Turno, silo: number, viajeDestino: number | null, tx: Tx) =>
        tx.insert(turnosTable).values({ turnoId: turno.turnoId, silo, viajeDestino, ...aFila(turno) });

    const actualizarTurno = (turno: Turno, tx: Tx) =>
        tx.update(turnosTable).set(aFila(turno)).where(eq(turnosTable.turnoId, turno.turnoId));

    const guardarDia = (silo: number, fecha: string, dia: ConfiguracionDia, tx: Tx) =>
        tx
            .insert(siloDiasTable)
            .values({ silo, fecha, ...dia })
            .onConflictDoUpdate({ target: [siloDiasTable.silo, siloDiasTable.fecha], set: { ...dia } });

    const findViajeDestinoDeTurno = async (turnoId: string, tx: Tx) => {
        const [fila] = await tx.select({ viajeDestino: turnosTable.viajeDestino }).from(turnosTable).where(eq(turnosTable.turnoId, turnoId));
        return fila?.viajeDestino ?? null;
    };

    // Escanear el pase en la portería es la prueba de que el camión llegó:
    // la parada pasa a "llegado" sin que el camionero tenga que tocar nada.
    const marcarLlegadaDeParada = (viajeDestino: number, ahora: Date, tx: Tx) =>
        tx
            .update(viajeDestinosTable)
            .set({ estado: "llegado", llegadaReal: ahora })
            .where(and(eq(viajeDestinosTable.id, viajeDestino), inArray(viajeDestinosTable.estado, ["pendiente", "en_camino"])));

    // Los datos del camión para la confirmación de la portería. Null cuando el
    // turno no vino de un viaje (los que el silo carga a mano).
    const datosDeViaje = async (viajeDestino: number | null, tx?: Tx) => {
        if (viajeDestino === null) return null;

        const conexion = tx ?? db;
        const [fila] = await conexion
            .select({
                viaje: viajesTable.id,
                ctg: viajesTable.ctg,
                grano: viajesTable.grano,
                origen: viajesTable.origenNombre,
                destino: viajeDestinosTable.nombre,
                orden: viajeDestinosTable.orden,
                kgADescargar: viajeDestinosTable.kgADescargar,
                chofer: { nombre: choferesTable.nombre, apellido: choferesTable.apellido, dni: choferesTable.dni },
                vehiculo: {
                    patenteTractor: vehiculosTable.patenteTractor,
                    patenteAcoplado: vehiculosTable.patenteAcoplado
                }
            })
            .from(viajeDestinosTable)
            .innerJoin(viajesTable, eq(viajeDestinosTable.viaje, viajesTable.id))
            .innerJoin(choferesTable, eq(viajesTable.chofer, choferesTable.id))
            .innerJoin(vehiculosTable, eq(viajesTable.vehiculo, vehiculosTable.id))
            .where(eq(viajeDestinosTable.id, viajeDestino))
            .limit(1);

        return fila;
    };

    // El pase de otro silo no existe para esta portería; saber de quién es
    // permite decirlo en vez de un "no encontrado" a secas.
    const findTurnoEnOtroSilo = async (silo: number, codigo: string) => {
        const limpio = codigo.trim();
        const [fila] = await db
            .select({ silo: silosTable.nombre })
            .from(turnosTable)
            .innerJoin(silosTable, eq(turnosTable.silo, silosTable.id))
            .where(and(ne(turnosTable.silo, silo), or(eq(turnosTable.qrToken, limpio), eq(turnosTable.turnoId, limpio))))
            .limit(1);
        return fila;
    };

    const turnosDeParadas = async (viajeDestinos: number[]) => {
        if (viajeDestinos.length === 0) return [];
        const filas = await db
            .select({ turno: turnosTable, codigo: silosTable.codigo, siloNombre: silosTable.nombre })
            .from(turnosTable)
            .innerJoin(silosTable, eq(turnosTable.silo, silosTable.id))
            .where(inArray(turnosTable.viajeDestino, viajeDestinos));
        return filas.map(({ turno, codigo, siloNombre }) => ({ viajeDestino: turno.viajeDestino, siloNombre, turno: aTurno(turno, codigo) }));
    };

    // El stock nunca pasa la capacidad: si llega más de lo que entra, el silo
    // queda lleno y el excedente es un problema operativo, no un número negativo.
    const sumarAlStock = (silo: number, kg: number, tx: Tx) =>
        tx
            .update(silosTable)
            .set({ stockKg: sql`least(${silosTable.capacidadKg}, ${silosTable.stockKg} + ${kg})` })
            .where(eq(silosTable.id, silo));

    // Lo que todavía tiene que entrar al silo: paradas de viajes en curso que
    // no terminaron de descargar acá.
    const cargaEntrante = (silo: number) =>
        db
            .select({
                parada: viajeDestinosTable.id,
                estado: viajeDestinosTable.estado,
                kg: viajeDestinosTable.kgADescargar,
                patente: vehiculosTable.patenteTractor,
                chofer: sql<string>`${choferesTable.nombre} || ' ' || ${choferesTable.apellido}`,
                turno: turnosTable.slotInicio,
                fechaTurno: turnosTable.fecha
            })
            .from(viajeDestinosTable)
            .innerJoin(viajesTable, eq(viajeDestinosTable.viaje, viajesTable.id))
            .innerJoin(choferesTable, eq(viajesTable.chofer, choferesTable.id))
            .innerJoin(vehiculosTable, eq(viajesTable.vehiculo, vehiculosTable.id))
            .leftJoin(turnosTable, eq(turnosTable.viajeDestino, viajeDestinosTable.id))
            .where(
                and(
                    eq(viajeDestinosTable.silo, silo),
                    eq(viajesTable.estado, "en_curso"),
                    inArray(viajeDestinosTable.estado, ["pendiente", "en_camino", "llegado"])
                )
            );

    return {
        sumarAlStock,
        cargaEntrante,
        findSiloDeCuenta,
        bloquearSilo,
        cargarEstado,
        insertarTurno,
        actualizarTurno,
        guardarDia,
        findViajeDestinoDeTurno,
        marcarLlegadaDeParada,
        datosDeViaje,
        findTurnoEnOtroSilo,
        turnosDeParadas
    };
}

export type TurneroRepository = ReturnType<typeof createTurneroRepository>;
