import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Parada = { lat: number; lon: number; nombre: string };

type RouteMapProps = {
    geometria: [number, number][];
    origen: Parada;
    destinos: Parada[];
};

// Leaflet dibuja en SVG con atributos, que no resuelven `var(--x)`: se lee
// el valor real del token para que el mapa use los mismos colores que el
// resto de la app.
function token(nombre: string): string {
    return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

function marcarParada(mapa: L.Map, { lat, lon, nombre }: Parada, color: string) {
    L.circleMarker([lat, lon], { radius: 8, color: token("--asfalto-0"), weight: 3, fillColor: color, fillOpacity: 1 })
        .bindTooltip(nombre)
        .addTo(mapa);
}

export function RouteMap({ geometria, origen, destinos }: RouteMapProps) {
    const contenedor = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!contenedor.current) return;

        // El scroll con la rueda o un dedo sobre el mapa le robaba el scroll
        // a la página en el celular: se mueve con dos dedos o con los botones.
        const mapa = L.map(contenedor.current, { scrollWheelZoom: false, dragging: !L.Browser.mobile });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 18,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(mapa);

        const linea = L.polyline(geometria, { color: token("--ruta-700"), weight: 5, opacity: 0.9 }).addTo(mapa);
        marcarParada(mapa, origen, token("--asfalto-700"));
        destinos.forEach((destino) => marcarParada(mapa, destino, token("--servicio-600")));
        mapa.fitBounds(linea.getBounds(), { padding: [24, 24] });

        return () => {
            mapa.remove();
        };
    }, [geometria, origen, destinos]);

    return (
        <div
            ref={contenedor}
            role="img"
            aria-label={`Mapa del recorrido de ${origen.nombre} a ${destinos.map((d) => d.nombre).join(", ")}`}
            style={{
                height: 260,
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border-default)",
                overflow: "hidden",
                zIndex: 0
            }}
        />
    );
}
