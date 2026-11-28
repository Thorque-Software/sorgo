import { fetchRuta } from "./fetchRuta";
import { Coordenada, RutaCalculada, Ruteador, Tramo } from "./routing.types";

type OsrmRespuesta = {
    routes: {
        distance: number;
        duration: number;
        geometry: { coordinates: [number, number][] };
        legs: { distance: number; duration: number }[];
    }[];
};

const OSRM_URL = "https://router.project-osrm.org/route/v1/driving";

const formatearPunto = ({ lat, lon }: Coordenada) => `${lon},${lat}`;

// OSRM no conoce el reloj: las llegadas se acumulan tramo a tramo desde la
// salida. Sin datos de tránsito, la demora es siempre 0.
const acumularTramos = (legs: OsrmRespuesta["routes"][number]["legs"], salida: Date): Tramo[] => {
    let instante = salida.getTime();
    return legs.map((leg) => {
        instante += leg.duration * 1000;
        return {
            distanciaMetros: Math.round(leg.distance),
            duracionSegundos: Math.round(leg.duration),
            demoraTransitoSegundos: 0,
            llegada: new Date(instante)
        };
    });
};

// Respaldo sin clave: rutea como auto y sin tránsito. Sirve para desarrollar
// y para la demo si TomTom no responde.
export function createOsrmRuteador(): Ruteador {
    const calcularRuta = async (puntos: Coordenada[], salida: Date): Promise<RutaCalculada> => {
        const url = `${OSRM_URL}/${puntos.map(formatearPunto).join(";")}?overview=full&geometries=geojson`;
        const { routes } = await fetchRuta<OsrmRespuesta>(url, "OSRM");
        const [ruta] = routes;
        const tramos = acumularTramos(ruta.legs, salida);

        return {
            fuente: "osrm",
            distanciaMetros: Math.round(ruta.distance),
            duracionSegundos: Math.round(ruta.duration),
            demoraTransitoSegundos: 0,
            llegada: tramos[tramos.length - 1].llegada,
            geometria: ruta.geometry.coordinates.map(([lon, lat]): [number, number] => [lat, lon]),
            tramos
        };
    };

    return { calcularRuta };
}
