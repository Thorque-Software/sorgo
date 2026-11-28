import { NotFound } from "bradb";
import { Database, Tx } from "../../db/client";
import { ApiError, ValidationError } from "../../lib/http/errors";
import { Ruteador, RutaCalculada, Tramo } from "../../lib/routing/routing.types";
import { enHoraArgentina, minutosEntre } from "../../lib/fechas";
import type { TurneroService, Turno } from "../turnero";
import type { DocumentsService } from "../documents";
import { ViajeConVehiculo, ViajeDestino, ViajeRepository } from "./viaje.repository";
import { Paso, clavePaso, recorridoPendiente, siguientePaso } from "./viaje.pasos";

export type ViajeServiceDeps = {
    db: Database;
    repository: ViajeRepository;
    ruteador: Ruteador;
    turnero: Pick<TurneroService, "asegurarTurno" | "turnosDeParadas" | "registrarDescarga">;
    documentos: Pick<DocumentsService, "ultimoLegajoPorEntidad">;
};

type TurnoDeParada = { siloNombre: string; turno: Turno };

function describirTurno(deParada: TurnoDeParada | undefined) {
    if (!deParada) return null;
    const { siloNombre, turno } = deParada;
    return {
        silo: siloNombre,
        fecha: turno.fecha,
        slotInicio: turno.slotInicio,
        slotFin: turno.slotFin,
        darsena: turno.darsena,
        estado: turno.estado,
        qrToken: turno.qrToken,
        reprogramaciones: turno.reprogramaciones
    };
}

const describirPaso = (paso: Paso | null) => (paso ? { clave: clavePaso(paso), ...paso } : null);

const describirRuta = (ruta: RutaCalculada, partida: { nombre: string }) => ({
    fuente: ruta.fuente,
    partida: partida.nombre,
    total: {
        distanciaMetros: ruta.distanciaMetros,
        duracionSegundos: ruta.duracionSegundos,
        demoraTransitoSegundos: ruta.demoraTransitoSegundos,
        llegada: ruta.llegada
    },
    geometria: ruta.geometria
});

const datosDelViaje = ({ viaje, vehiculo, chofer }: ViajeConVehiculo) => ({
    id: viaje.id,
    chofer: `${chofer.nombre} ${chofer.apellido}`,
    estado: viaje.estado,
    ctg: viaje.ctg,
    salidaPrevista: viaje.salidaPrevista,
    salidaReal: viaje.salidaReal,
    vehiculo,
    origen: { nombre: viaje.origenNombre, lat: viaje.origenLat, lon: viaje.origenLon }
});

const armarDetalle = (
    fila: ViajeConVehiculo,
    destinos: ViajeDestino[],
    ruta: ReturnType<typeof describirRuta> | null,
    estimaciones: Map<number, Tramo>,
    turnos: Map<number, TurnoDeParada>,
    avisos: Map<number, string>
) => ({
    ...datosDelViaje(fila),
    siguientePaso: describirPaso(siguientePaso(fila.viaje.estado, destinos)),
    ruta,
    destinos: destinos.map((destino) => ({
        id: destino.id,
        orden: destino.orden,
        nombre: destino.nombre,
        lat: destino.lat,
        lon: destino.lon,
        estado: destino.estado,
        llegadaReal: destino.llegadaReal,
        completadoEn: destino.completadoEn,
        kgADescargar: destino.kgADescargar,
        estimacion: estimaciones.get(destino.id) ?? null,
        tieneTurnero: destino.silo !== null,
        turno: describirTurno(turnos.get(destino.id)),
        avisoTurno: avisos.get(destino.id) ?? null
    }))
});

// La lista no rutea nada: con muchos viajes serían muchas consultas a
// TomTom, y para elegir un viaje alcanza con lo que ya está guardado.
const armarResumen = (fila: ViajeConVehiculo, destinos: ViajeDestino[], turnos: Map<number, TurnoDeParada>) => ({
    ...datosDelViaje(fila),
    destinos: destinos.map(({ id, orden, nombre, estado, kgADescargar }) => ({ id, orden, nombre, estado, kgADescargar, turno: describirTurno(turnos.get(id)) })),
    paradasCompletadas: destinos.filter((d) => d.estado === "completado").length,
    terminadoEn: destinos[destinos.length - 1]?.completadoEn ?? null
});

export type ViajeDetalle = ReturnType<typeof armarDetalle>;
export type ViajeResumen = ReturnType<typeof armarResumen>;

export function createViajeService({ db, repository, ruteador, turnero, documentos }: ViajeServiceDeps) {
    const turnosPorParada = async (destinos: { id: number }[]) => {
        const filas = await turnero.turnosDeParadas(destinos.map((d) => d.id));
        return new Map(filas.flatMap(({ viajeDestino, siloNombre, turno }) => (viajeDestino ? [[viajeDestino, { siloNombre, turno }]] : [])));
    };

    // El turno se pide recién con el viaje en curso, porque recién ahí hay una
    // llegada real que calcular. Sin CTG no hay carta de porte y el silo no
    // puede dar turno.
    const asegurarTurnos = async (fila: ViajeConVehiculo, destinos: ViajeDestino[], estimaciones: Map<number, Tramo>) => {
        const avisos = new Map<number, string>();
        const { viaje, chofer, vehiculo } = fila;
        if (viaje.estado !== "en_curso" || !viaje.ctg || !viaje.salidaReal) return avisos;

        const salida = enHoraArgentina(viaje.salidaReal);
        // El silo sólo da turno si el último legajo del camionero permite
        // emitir el pase: sin legajo, rechazado o vencido, no entra.
        const legajo = (await documentos.ultimoLegajoPorEntidad("driver", [viaje.chofer])).get(viaje.chofer);
        const legajoEnRegla = legajo?.puedeEmitirQr ?? false;

        for (const destino of destinos) {
            const estimacion = estimaciones.get(destino.id);
            if (destino.silo === null || !estimacion || (destino.estado !== "pendiente" && destino.estado !== "en_camino")) continue;

            const { aviso } = await turnero.asegurarTurno({
                viajeDestino: destino.id,
                silo: destino.silo,
                llegada: enHoraArgentina(estimacion.llegada),
                viaje: {
                    cpe: viaje.ctg,
                    chofer: `${chofer.nombre} ${chofer.apellido}`,
                    patente: vehiculo.patenteTractor,
                    grano: viaje.grano,
                    ocrHabilitado: legajoEnRegla,
                    fechaCPE: salida.fecha,
                    horaSalidaCPE: salida.hora,
                    etaMinutos: minutosEntre(viaje.salidaReal, estimacion.llegada)
                }
            });
            if (aviso) avisos.set(destino.id, aviso);
        }
        return avisos;
    };

    const buscarViaje = async (cuenta: number, id: number) => {
        const fila = await repository.findViajeDeCuenta(cuenta, id);
        if (!fila) throw new NotFound("No encontramos ese viaje entre los tuyos");

        const destinos = await repository.findDestinos(id);
        if (destinos.length === 0) throw new NotFound("Este viaje todavía no tiene destinos cargados");

        return { fila, destinos };
    };

    const resumir = async (filas: ViajeConVehiculo[]): Promise<ViajeResumen[]> => {
        const destinos = await repository.findDestinosDeViajes(filas.map((f) => f.viaje.id));
        const turnos = await turnosPorParada(destinos);
        return filas.map((fila) => armarResumen(fila, destinos.filter((d) => d.viaje === fila.viaje.id), turnos));
    };

    const misViajes = async (cuenta: number): Promise<ViajeResumen[]> => resumir(await repository.findViajesDeCuenta(cuenta));

    // Misma lista que ve el camionero, acotada a los viajes de la empresa:
    // el panel del transporte entra por acá.
    const viajesDeTransporte = async (user: number, chofer?: number): Promise<ViajeResumen[]> =>
        resumir(await repository.findViajesDeTransporte(user, chofer));

    // Un viaje que todavía no salió se estima a su hora prevista; uno en
    // curso, desde ahora. Las paradas ya cerradas no se rutean.
    const calcularLoQueFalta = async (fila: ViajeConVehiculo, destinos: ViajeDestino[]) => {
        const origen = { nombre: fila.viaje.origenNombre, lat: fila.viaje.origenLat, lon: fila.viaje.origenLon };
        const recorrido = recorridoPendiente(origen, destinos);
        if (!recorrido || recorrido.porRecorrer.length === 0) return { ruta: null, estimaciones: new Map<number, Tramo>() };

        const salida = fila.viaje.estado === "planificado" ? fila.viaje.salidaPrevista : new Date();
        const ruta = await ruteador.calcularRuta([recorrido.partida, ...recorrido.porRecorrer], salida);
        const estimaciones = new Map(recorrido.porRecorrer.map((destino, i) => [destino.id, ruta.tramos[i]]));

        return { ruta: describirRuta(ruta, recorrido.partida), estimaciones };
    };

    // La ruta se calcula en cada pedido y no se guarda: el tránsito cambia y
    // el camionero tiene que ver el estimado de ahora.
    const detalle = async (cuenta: number, id: number): Promise<ViajeDetalle> => {
        const { fila, destinos } = await buscarViaje(cuenta, id);
        const { ruta, estimaciones } = await calcularLoQueFalta(fila, destinos);
        const avisos = await asegurarTurnos(fila, destinos, estimaciones);
        return armarDetalle(fila, destinos, ruta, estimaciones, await turnosPorParada(destinos), avisos);
    };

    const ejecutarPaso = async (paso: Paso, viajeId: number, destinos: ViajeDestino[], tx: Tx) => {
        const ahora = new Date();

        if (paso.tipo === "salir") {
            await repository.iniciarViaje(viajeId, ahora, tx);
            await repository.actualizarDestino(destinos[0].id, { estado: "en_camino" }, tx);
            return false;
        }

        if (paso.tipo === "llegar") {
            await repository.actualizarDestino(paso.destino.id, { estado: "llegado", llegadaReal: ahora }, tx);
            return false;
        }

        await repository.actualizarDestino(paso.destino.id, { estado: "completado", completadoEn: ahora }, tx);
        // Terminar de descargar en un silo es lo que mueve su stock real: en la
        // misma transacción, para que el grano no quede contado a medias.
        const descargada = destinos.find((d) => d.id === paso.destino.id);
        if (descargada?.silo && descargada.kgADescargar) {
            await turnero.registrarDescarga(descargada.silo, descargada.kgADescargar, tx);
        }
        const siguiente = destinos[destinos.findIndex((d) => d.id === paso.destino.id) + 1];
        if (siguiente) {
            await repository.actualizarDestino(siguiente.id, { estado: "en_camino" }, tx);
            return false;
        }
        await repository.finalizarViaje(viajeId, tx);
        return true;
    };

    const avanzar = async (cuenta: number, id: number, claveEsperada: string) => {
        const { fila, destinos } = await buscarViaje(cuenta, id);
        const paso = siguientePaso(fila.viaje.estado, destinos);

        if (!paso) throw new ValidationError("Este viaje ya no tiene pasos pendientes");
        if (clavePaso(paso) !== claveEsperada) {
            throw new ApiError(409, "Tu viaje ya avanzó. Actualizá la pantalla.", "PasoDesactualizado");
        }
        // Un camión está en un solo viaje a la vez: los horarios y la
        // posición de uno pisarían los del otro.
        if (paso.tipo === "salir" && (await repository.hayOtroViajeEnCurso(cuenta, id))) {
            throw new ValidationError("Terminá el viaje que tenés en curso antes de salir con otro");
        }

        const viajeFinalizado = await db.transaction((tx) => ejecutarPaso(paso, id, destinos, tx));
        return { paso: clavePaso(paso), viajeFinalizado };
    };

    return { misViajes, detalle, avanzar, viajesDeTransporte };
}

export type ViajeService = ReturnType<typeof createViajeService>;
