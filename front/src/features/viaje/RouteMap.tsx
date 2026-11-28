import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type ParadaEnMapa = { lat: number; lon: number; nombre: string; cerrada: boolean };

type RouteMapProps = {
    geometria: [number, number][];
    origen: { lat: number; lon: number; nombre: string };
    paradas: ParadaEnMapa[];
    alto: number | string;
    // En pantalla completa el mapa se arrastra con un dedo; chico, no, para
    // no robarle el scroll a la página en el celular.
    interactivo?: boolean;
    capaTransito?: { url: string; onError: () => void };
    // Para capas que maneja otro componente (la simulación) sobre el mismo mapa.
    onMapa?: (mapa: L.Map | null) => void;
};

// Leaflet dibuja en SVG con atributos, que no resuelven `var(--x)`: se lee
// el valor real del token para que el mapa use los mismos colores que el
// resto de la app.
function token(nombre: string): string {
    return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

function marcar(mapa: L.Map, { lat, lon, nombre }: { lat: number; lon: number; nombre: string }, color: string) {
    return L.circleMarker([lat, lon], { radius: 8, color: token("--asfalto-0"), weight: 3, fillColor: color, fillOpacity: 1 })
        .bindTooltip(nombre)
        .addTo(mapa);
}

export function RouteMap({ geometria, origen, paradas, alto, interactivo = false, capaTransito, onMapa }: RouteMapProps) {
    const contenedor = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!contenedor.current) return;

        const mapa = L.map(contenedor.current, {
            scrollWheelZoom: interactivo,
            dragging: interactivo || !L.Browser.mobile
        });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 18,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(mapa);

        if (capaTransito) {
            L.tileLayer(capaTransito.url, { maxZoom: 18, opacity: 0.85, attribution: "Tránsito &copy; TomTom" })
                .once("tileerror", capaTransito.onError)
                .addTo(mapa);
        }

        const puntos: L.LatLngExpression[] = [[origen.lat, origen.lon], ...paradas.map((p): L.LatLngExpression => [p.lat, p.lon])];
        if (geometria.length > 0) {
            L.polyline(geometria, { color: token("--ruta-700"), weight: 5, opacity: 0.9 }).addTo(mapa);
        }
        marcar(mapa, origen, token("--asfalto-500"));
        paradas.forEach((parada) => marcar(mapa, parada, token(parada.cerrada ? "--asfalto-400" : "--servicio-600")));
        mapa.fitBounds(L.latLngBounds(geometria.length > 0 ? geometria : puntos), { padding: [24, 24] });
        onMapa?.(mapa);

        return () => {
            onMapa?.(null);
            mapa.remove();
        };
    }, [geometria, origen, paradas, interactivo, capaTransito, onMapa]);

    return (
        <div
            ref={contenedor}
            role="img"
            aria-label={`Mapa del recorrido desde ${origen.nombre} hasta ${paradas.map((p) => p.nombre).join(", ")}`}
            style={{ height: alto, width: "100%", zIndex: 0 }}
        />
    );
}
