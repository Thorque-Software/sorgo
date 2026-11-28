import { and, eq, inArray } from "drizzle-orm";
import { Database, Tx } from "../../db/client";
import { silosTable, siloDiasTable } from "./silo.schema";
import { turnosTable } from "./turno.schema";
import { viajeDestinosTable } from "../viaje/viaje.schema";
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

    const turnosDeParadas = async (viajeDestinos: number[]) => {
        if (viajeDestinos.length === 0) return [];
        const filas = await db
            .select({ turno: turnosTable, codigo: silosTable.codigo, siloNombre: silosTable.nombre })
            .from(turnosTable)
            .innerJoin(silosTable, eq(turnosTable.silo, silosTable.id))
            .where(inArray(turnosTable.viajeDestino, viajeDestinos));
        return filas.map(({ turno, codigo, siloNombre }) => ({ viajeDestino: turno.viajeDestino, siloNombre, turno: aTurno(turno, codigo) }));
    };

    return {
        findSiloDeCuenta,
        bloquearSilo,
        cargarEstado,
        insertarTurno,
        actualizarTurno,
        guardarDia,
        findViajeDestinoDeTurno,
        marcarLlegadaDeParada,
        turnosDeParadas
    };
}

export type TurneroRepository = ReturnType<typeof createTurneroRepository>;
