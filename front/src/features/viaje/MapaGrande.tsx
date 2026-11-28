import { useEffect, useMemo, useState } from "react";
import { Alert, IconButton, Switch } from "../../design-system";
import { RouteMap } from "./RouteMap";
import type { ParadaEnMapa } from "./RouteMap";

type MapaGrandeProps = {
    geometria: [number, number][];
    origen: { lat: number; lon: number; nombre: string };
    paradas: ParadaEnMapa[];
    // null cuando no hay clave de TomTom: el interruptor de tránsito no se muestra.
    urlTransito: string | null;
    onCerrar: () => void;
};

// Mismos colores que pinta TomTom en su capa "relative": la leyenda tiene
// que coincidir con lo que se ve en las calles.
const LEYENDA = [
    { color: "var(--exito-600)", texto: "Fluido" },
    { color: "var(--senal-500)", texto: "Lento" },
    { color: "var(--error-600)", texto: "Detenido" }
];

function Leyenda() {
    return (
        <ul style={{ display: "flex", gap: "var(--space-4)", listStyle: "none", margin: 0, padding: 0, fontSize: "var(--text-sm)" }}>
            {LEYENDA.map(({ color, texto }) => (
                <li key={texto} style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                    <span aria-hidden style={{ width: 20, height: 6, borderRadius: "var(--radius-pill)", background: color }} />
                    {texto}
                </li>
            ))}
        </ul>
    );
}

// Ocupa toda la pantalla: en el celular el mapa chico no alcanza para ver por
// dónde está cargada la ruta.
export function MapaGrande({ geometria, origen, paradas, urlTransito, onCerrar }: MapaGrandeProps) {
    const [conTransito, setConTransito] = useState(urlTransito !== null);
    const [transitoCaido, setTransitoCaido] = useState(false);

    useEffect(() => {
        const cerrarConEscape = (evento: KeyboardEvent) => evento.key === "Escape" && onCerrar();
        const overflowAnterior = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", cerrarConEscape);
        return () => {
            document.body.style.overflow = overflowAnterior;
            window.removeEventListener("keydown", cerrarConEscape);
        };
    }, [onCerrar]);

    const capaTransito = useMemo(
        () => (conTransito && urlTransito ? { url: urlTransito, onError: () => setTransitoCaido(true) } : undefined),
        [conTransito, urlTransito]
    );

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Mapa del viaje"
            style={{ position: "fixed", inset: 0, zIndex: 2000, display: "flex", flexDirection: "column", background: "var(--asfalto-0)" }}
        >
            <header
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--space-3)",
                    padding: "var(--space-2) var(--space-3) var(--space-2) var(--space-4)",
                    borderBottom: "1px solid var(--border-subtle)"
                }}
            >
                <h2 style={{ flex: 1, font: "var(--weight-bold) var(--text-xl) var(--font-display)" }}>Mapa del viaje</h2>
                {urlTransito ? (
                    <Switch label="Tránsito" checked={conTransito} onChange={(e) => setConTransito(e.target.checked)} />
                ) : null}
                <IconButton icon="x" label="Cerrar mapa" size="lg" onClick={onCerrar} />
            </header>

            {conTransito && transitoCaido ? (
                <Alert tone="warning" title="La capa de tránsito no está disponible ahora">
                    La ruta y los horarios siguen calculados con el tránsito en vivo.
                </Alert>
            ) : null}

            <div style={{ flex: 1, minHeight: 0 }}>
                <RouteMap geometria={geometria} origen={origen} paradas={paradas} alto="100%" interactivo capaTransito={capaTransito} />
            </div>

            {conTransito && !transitoCaido ? (
                <footer style={{ padding: "var(--space-3) var(--space-4)", borderTop: "1px solid var(--border-subtle)" }}>
                    <Leyenda />
                </footer>
            ) : null}
        </div>
    );
}
