import { NotFound } from "bradb";
import { Ruteador, RutaCalculada } from "../../lib/routing/routing.types";
import { ViajeActivo, ViajeDestino, ViajeRepository } from "./viaje.repository";

export type ViajeServiceDeps = {
    repository: ViajeRepository;
    ruteador: Ruteador;
};

const armarViajeActual = ({ viaje, vehiculo }: ViajeActivo, destinos: ViajeDestino[], ruta: RutaCalculada) => ({
    id: viaje.id,
    estado: viaje.estado,
    ctg: viaje.ctg,
    salidaPrevista: viaje.salidaPrevista,
    vehiculo,
    origen: { nombre: viaje.origenNombre, lat: viaje.origenLat, lon: viaje.origenLon },
    fuente: ruta.fuente,
    total: {
        distanciaMetros: ruta.distanciaMetros,
        duracionSegundos: ruta.duracionSegundos,
        demoraTransitoSegundos: ruta.demoraTransitoSegundos,
        llegada: ruta.llegada
    },
    geometria: ruta.geometria,
    destinos: destinos.map((destino, i) => ({
        id: destino.id,
        orden: destino.orden,
        nombre: destino.nombre,
        lat: destino.lat,
        lon: destino.lon,
        ...ruta.tramos[i]
    }))
});

export type ViajeActual = ReturnType<typeof armarViajeActual>;

export function createViajeService({ repository, ruteador }: ViajeServiceDeps) {
    // La ruta se calcula en cada pedido y no se guarda: el tránsito cambia y
    // el camionero tiene que ver el estimado de ahora.
    const viajeActual = async (cuenta: number): Promise<ViajeActual> => {
        const activo = await repository.findViajeActivoDeCuenta(cuenta);
        if (!activo) throw new NotFound("No tenés viajes asignados");

        const destinos = await repository.findDestinos(activo.viaje.id);
        if (destinos.length === 0) throw new NotFound("Tu viaje todavía no tiene destinos cargados");

        const origen = { lat: activo.viaje.origenLat, lon: activo.viaje.origenLon };
        const ruta = await ruteador.calcularRuta([origen, ...destinos], activo.viaje.salidaPrevista);

        return armarViajeActual(activo, destinos, ruta);
    };

    return { viajeActual };
}

export type ViajeService = ReturnType<typeof createViajeService>;
