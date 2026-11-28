import { NotFound } from "bradb";
import { Database, Tx } from "../../db/client";
import { ApiError, ValidationError } from "../../lib/http/errors";
import { Ruteador, RutaCalculada, Tramo } from "../../lib/routing/routing.types";
import { ViajeConVehiculo, ViajeDestino, ViajeRepository } from "./viaje.repository";
import { Paso, clavePaso, recorridoPendiente, siguientePaso } from "./viaje.pasos";

export type ViajeServiceDeps = {
    db: Database;
    repository: ViajeRepository;
    ruteador: Ruteador;
};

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

const datosDelViaje = ({ viaje, vehiculo }: ViajeConVehiculo) => ({
    id: viaje.id,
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
    estimaciones: Map<number, Tramo>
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
        estimacion: estimaciones.get(destino.id) ?? null
    }))
});

// La lista no rutea nada: con muchos viajes serían muchas consultas a
// TomTom, y para elegir un viaje alcanza con lo que ya está guardado.
const armarResumen = (fila: ViajeConVehiculo, destinos: ViajeDestino[]) => ({
    ...datosDelViaje(fila),
    destinos: destinos.map(({ id, orden, nombre, estado }) => ({ id, orden, nombre, estado })),
    paradasCompletadas: destinos.filter((d) => d.estado === "completado").length,
    terminadoEn: destinos[destinos.length - 1]?.completadoEn ?? null
});

export type ViajeDetalle = ReturnType<typeof armarDetalle>;
export type ViajeResumen = ReturnType<typeof armarResumen>;

export function createViajeService({ db, repository, ruteador }: ViajeServiceDeps) {
    const buscarViaje = async (cuenta: number, id: number) => {
        const fila = await repository.findViajeDeCuenta(cuenta, id);
        if (!fila) throw new NotFound("No encontramos ese viaje entre los tuyos");

        const destinos = await repository.findDestinos(id);
        if (destinos.length === 0) throw new NotFound("Este viaje todavía no tiene destinos cargados");

        return { fila, destinos };
    };

    const misViajes = async (cuenta: number): Promise<ViajeResumen[]> => {
        const filas = await repository.findViajesDeCuenta(cuenta);
        const destinos = await repository.findDestinosDeViajes(filas.map((f) => f.viaje.id));
        return filas.map((fila) => armarResumen(fila, destinos.filter((d) => d.viaje === fila.viaje.id)));
    };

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
        return armarDetalle(fila, destinos, ruta, estimaciones);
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

    return { misViajes, detalle, avanzar };
}

export type ViajeService = ReturnType<typeof createViajeService>;
