import { useEffect } from "react";
import L from "leaflet";
import {
    avanzarCamiones,
    contarPorCelda,
    crearCamiones,
    medirCorredor,
    nivelDeCarga,
    partirEnSegmentos,
    posicionEn
} from "./motor";
import type { Corredor, NivelDeCarga } from "./motor";

type SimulacionCapaProps = {
    mapa: L.Map;
    corredores: Corredor[];
    cantidad: number;
};

const INTERVALO_MS = 400;
// Con 5.000 puntos moviéndose el celular se arrastra: se dibuja una muestra,
// pero la congestión se calcula con todos los camiones.
const MAXIMO_DIBUJADOS = 400;

function token(nombre: string): string {
    return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

// No renderiza nada en React: maneja capas de Leaflet en un canvas y las
// actualiza en cada paso sin pasar por el estado, que con miles de camiones
// por segundo sería demasiado lento.
export function SimulacionCapa({ mapa, corredores, cantidad }: SimulacionCapaProps) {
    // Sólo al prender la simulación: cambiar la cantidad no le mueve el mapa al camionero.
    useEffect(() => {
        mapa.fitBounds(L.latLngBounds(corredores.flatMap((c) => c.geometria)), { padding: [16, 16] });
    }, [mapa, corredores]);

    useEffect(() => {
        const lienzo = L.canvas({ padding: 0.5 });
        const colores: Record<NivelDeCarga, string> = {
            fluido: token("--exito-600"),
            lento: token("--senal-500"),
            cargado: token("--error-600")
        };

        const medidos = corredores.map(medirCorredor);
        const segmentos = medidos.flatMap(partirEnSegmentos).map((segmento) => ({
            ...segmento,
            nivel: "fluido" as NivelDeCarga,
            linea: L.polyline(segmento.puntos, { renderer: lienzo, color: colores.fluido, weight: 8, opacity: 0.9 }).addTo(mapa)
        }));

        let camiones = crearCamiones(cantidad, medidos);
        const marcadores = camiones.slice(0, MAXIMO_DIBUJADOS).map((camion) =>
            L.circleMarker(posicionEn(medidos[camion.corredor], camion.km), {
                renderer: lienzo,
                // Blancos y chicos: se leen como vehículos sin tapar el color del tramo.
                radius: 2,
                stroke: false,
                fillColor: token("--asfalto-0"),
                fillOpacity: 0.9
            }).addTo(mapa)
        );

        let densidad = contarPorCelda(camiones, medidos);
        const paso = () => {
            camiones = avanzarCamiones(camiones, medidos, densidad, INTERVALO_MS / 1000);
            densidad = contarPorCelda(camiones, medidos);

            for (const segmento of segmentos) {
                const nivel = nivelDeCarga(densidad.get(segmento.celda) ?? 0);
                if (nivel !== segmento.nivel) {
                    segmento.nivel = nivel;
                    segmento.linea.setStyle({ color: colores[nivel] });
                }
            }
            marcadores.forEach((marcador, i) => marcador.setLatLng(posicionEn(medidos[camiones[i].corredor], camiones[i].km)));
        };

        const intervalo = window.setInterval(paso, INTERVALO_MS);
        return () => {
            window.clearInterval(intervalo);
            segmentos.forEach(({ linea }) => linea.remove());
            marcadores.forEach((marcador) => marcador.remove());
        };
    }, [mapa, corredores, cantidad]);

    return null;
}
