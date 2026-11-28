import { NotFound } from "bradb";
import { Database, Tx } from "../../db/client";
import { ApiError, ValidationError } from "../../lib/http/errors";
import { Ruteador, RutaCalculada, Tramo } from "../../lib/routing/routing.types";
import { ViajeActivo, ViajeDestino, ViajeRepository } from "./viaje.repository";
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

const armarViajeActual = (
    { viaje, vehiculo }: ViajeActivo,
    destinos: ViajeDestino[],
    ruta: ReturnType<typeof describirRuta> | null,
    estimaciones: Map<number, Tramo>
) => ({
    id: viaje.id,
    estado: viaje.estado,
    ctg: viaje.ctg,
    salidaPrevista: viaje.salidaPrevista,
    salidaReal: viaje.salidaReal,
    vehiculo,
    origen: { nombre: viaje.origenNombre, lat: viaje.origenLat, lon: viaje.origenLon },
    siguientePaso: describirPaso(siguientePaso(viaje.estado, destinos)),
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

export type ViajeActual = ReturnType<typeof armarViajeActual>;

export function createViajeService({ db, repository, ruteador }: ViajeServiceDeps) {
    const buscarViajeActivo = async (cuenta: number) => {
        const activo = await repository.findViajeActivoDeCuenta(cuenta);
        if (!activo) throw new NotFound("No tenés viajes asignados");

        const destinos = await repository.findDestinos(activo.viaje.id);
        if (destinos.length === 0) throw new NotFound("Tu viaje todavía no tiene destinos cargados");

        return { activo, destinos };
    };

    // Un viaje que todavía no salió se estima a su hora prevista; uno en
    // curso, desde ahora. Las paradas ya cerradas no se rutean.
    const calcularLoQueFalta = async (activo: ViajeActivo, destinos: ViajeDestino[]) => {
        const origen = { nombre: activo.viaje.origenNombre, lat: activo.viaje.origenLat, lon: activo.viaje.origenLon };
        const recorrido = recorridoPendiente(origen, destinos);
        if (!recorrido || recorrido.porRecorrer.length === 0) return { ruta: null, estimaciones: new Map<number, Tramo>() };

        const salida = activo.viaje.estado === "planificado" ? activo.viaje.salidaPrevista : new Date();
        const ruta = await ruteador.calcularRuta([recorrido.partida, ...recorrido.porRecorrer], salida);
        const estimaciones = new Map(recorrido.porRecorrer.map((destino, i) => [destino.id, ruta.tramos[i]]));

        return { ruta: describirRuta(ruta, recorrido.partida), estimaciones };
    };

    // La ruta se calcula en cada pedido y no se guarda: el tránsito cambia y
    // el camionero tiene que ver el estimado de ahora.
    const viajeActual = async (cuenta: number): Promise<ViajeActual> => {
        const { activo, destinos } = await buscarViajeActivo(cuenta);
        const { ruta, estimaciones } = await calcularLoQueFalta(activo, destinos);
        return armarViajeActual(activo, destinos, ruta, estimaciones);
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

    const avanzar = async (cuenta: number, claveEsperada: string) => {
        const { activo, destinos } = await buscarViajeActivo(cuenta);
        const paso = siguientePaso(activo.viaje.estado, destinos);

        if (!paso) throw new ValidationError("Este viaje ya no tiene pasos pendientes");
        if (clavePaso(paso) !== claveEsperada) {
            throw new ApiError(409, "Tu viaje ya avanzó. Actualizá la pantalla.", "PasoDesactualizado");
        }

        const viajeFinalizado = await db.transaction((tx) => ejecutarPaso(paso, activo.viaje.id, destinos, tx));
        return { paso: clavePaso(paso), viajeFinalizado };
    };

    return { viajeActual, avanzar };
}

export type ViajeService = ReturnType<typeof createViajeService>;
