import { fetchRuta } from "./fetchRuta";
import { Coordenada, RutaCalculada, Ruteador, Tramo } from "./routing.types";

type TomTomResumen = {
    lengthInMeters: number;
    travelTimeInSeconds: number;
    trafficDelayInSeconds: number;
    arrivalTime: string;
};

type TomTomRespuesta = {
    routes: {
        summary: TomTomResumen;
        legs: { summary: TomTomResumen; points: { latitude: number; longitude: number }[] }[];
    }[];
};

export type VehiculoTomTom = { pesoKg: number; altoMetros: number };

const TOMTOM_URL = "https://api.tomtom.com/routing/1/calculateRoute";

// TomTom pide latitud primero, al revés que OSRM.
const formatearPunto = ({ lat, lon }: Coordenada) => `${lat},${lon}`;

// `departAt` en el pasado lo rechaza TomTom: un viaje que ya debía salir se
// calcula desde ahora, con el tránsito de este momento.
const momentoDeSalida = (salida: Date) => (salida.getTime() > Date.now() ? salida.toISOString() : "now");

const aTramo = ({ summary }: TomTomRespuesta["routes"][number]["legs"][number]): Tramo => ({
    distanciaMetros: summary.lengthInMeters,
    duracionSegundos: summary.travelTimeInSeconds,
    demoraTransitoSegundos: summary.trafficDelayInSeconds,
    llegada: new Date(summary.arrivalTime)
});

export function createTomTomRuteador({ apiKey, vehiculo }: { apiKey: string; vehiculo: VehiculoTomTom }): Ruteador {
    const armarUrl = (puntos: Coordenada[], salida: Date) => {
        const parametros = new URLSearchParams({
            key: apiKey,
            travelMode: "truck",
            vehicleCommercial: "true",
            vehicleWeight: String(vehiculo.pesoKg),
            vehicleHeight: String(vehiculo.altoMetros),
            traffic: "true",
            departAt: momentoDeSalida(salida),
            routeRepresentation: "polyline"
        });
        return `${TOMTOM_URL}/${puntos.map(formatearPunto).join(":")}/json?${parametros}`;
    };

    const calcularRuta = async (puntos: Coordenada[], salida: Date): Promise<RutaCalculada> => {
        const { routes } = await fetchRuta<TomTomRespuesta>(armarUrl(puntos, salida), "TomTom");
        const [ruta] = routes;

        return {
            fuente: "tomtom",
            distanciaMetros: ruta.summary.lengthInMeters,
            duracionSegundos: ruta.summary.travelTimeInSeconds,
            demoraTransitoSegundos: ruta.summary.trafficDelayInSeconds,
            llegada: new Date(ruta.summary.arrivalTime),
            geometria: ruta.legs.flatMap((tramo) => tramo.points.map((p): [number, number] => [p.latitude, p.longitude])),
            tramos: ruta.legs.map(aTramo)
        };
    };

    return { calcularRuta };
}
