import { useEffect, useMemo, useState } from "react";
import type L from "leaflet";
import { Alert, IconButton, SegmentedControl, Switch } from "../../design-system";
import { getCorredores } from "../../api/simulacion";
import { RouteMap } from "./RouteMap";
import type { ParadaEnMapa } from "./RouteMap";
import { SimulacionCapa } from "./simulacion/SimulacionCapa";
import { useCorredores } from "./simulacion/useCorredores";

type MapaGrandeProps = {
    geometria: [number, number][];
    origen: { lat: number; lon: number; nombre: string };
    paradas: ParadaEnMapa[];
    // null cuando no hay clave de TomTom: el interruptor de tránsito no se muestra.
    urlTransito: string | null;
    onCerrar: () => void;
};

const CANTIDADES = ["100", "500", "1000", "5000"].map((value) => ({ value, label: Number(value).toLocaleString("es-AR") }));

// Mismos colores que pinta TomTom en su capa "relative" y que usa la
// simulación: la leyenda tiene que coincidir con lo que se ve en las calles.
function Leyenda({ textos }: { textos: [string, string, string] }) {
    const colores = ["var(--exito-600)", "var(--senal-500)", "var(--error-600)"];
    return (
        <ul style={{ display: "flex", gap: "var(--space-4)", listStyle: "none", margin: 0, padding: 0, fontSize: "var(--text-sm)" }}>
            {textos.map((texto, i) => (
                <li key={texto} style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                    <span aria-hidden style={{ width: 20, height: 6, borderRadius: "var(--radius-pill)", background: colores[i] }} />
                    {texto}
                </li>
            ))}
        </ul>
    );
}

function useBloquearPantalla(onCerrar: () => void) {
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
}

// Ocupa toda la pantalla: en el celular el mapa chico no alcanza para ver por
// dónde está cargada la ruta.
export function MapaGrande({ geometria, origen, paradas, urlTransito, onCerrar }: MapaGrandeProps) {
    const [conTransito, setConTransito] = useState(urlTransito !== null);
    const [transitoCaido, setTransitoCaido] = useState(false);
    const [simulando, setSimulando] = useState(false);
    const [cantidad, setCantidad] = useState("1000");
    const [mapa, setMapa] = useState<L.Map | null>(null);
    const corredores = useCorredores(getCorredores, simulando);

    useBloquearPantalla(onCerrar);

    // Tránsito real y camiones simulados pintan las mismas calles con los
    // mismos colores: mezclarlos confundiría qué es real y qué no.
    const mostrarTransito = conTransito && !simulando;
    const capaTransito = useMemo(
        () => (mostrarTransito && urlTransito ? { url: urlTransito, onError: () => setTransitoCaido(true) } : undefined),
        [mostrarTransito, urlTransito]
    );

    // La ruta del camionero también se llena de camiones simulados: es la que le importa ver.
    const corredoresConLaMia = useMemo(
        () => (corredores.tipo === "listo" ? [...corredores.corredores, ...(geometria.length > 1 ? [{ nombre: "Tu ruta", geometria }] : [])] : []),
        [corredores, geometria]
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
                {urlTransito && !simulando ? (
                    <Switch label="Tránsito" checked={conTransito} onChange={(e) => setConTransito(e.target.checked)} />
                ) : null}
                <IconButton icon="x" label="Cerrar mapa" size="lg" onClick={onCerrar} />
            </header>

            {mostrarTransito && transitoCaido ? (
                <Alert tone="warning" title="La capa de tránsito no está disponible ahora">
                    La ruta y los horarios siguen calculados con el tránsito en vivo.
                </Alert>
            ) : null}
            {simulando && corredores.tipo === "error" ? <Alert tone="error" title="No pudimos armar la simulación">{corredores.mensaje}</Alert> : null}

            <div style={{ flex: 1, minHeight: 0 }}>
                <RouteMap
                    geometria={geometria}
                    origen={origen}
                    paradas={paradas}
                    alto="100%"
                    interactivo
                    capaTransito={capaTransito}
                    onMapa={setMapa}
                />
                {simulando && mapa && corredoresConLaMia.length > 0 ? (
                    <SimulacionCapa mapa={mapa} corredores={corredoresConLaMia} cantidad={Number(cantidad)} />
                ) : null}
            </div>

            <footer
                style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--space-3)",
                    padding: "var(--space-3) var(--space-4)",
                    borderTop: "1px solid var(--border-subtle)"
                }}
            >
                <Switch label="Simular muchos camiones" checked={simulando} onChange={(e) => setSimulando(e.target.checked)} />
                {simulando ? (
                    <>
                        <SegmentedControl options={CANTIDADES} value={cantidad} onChange={setCantidad} size="sm" />
                        <Leyenda textos={["Pocos camiones", "Varios", "Muchos"]} />
                        <p style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>
                            {corredores.tipo === "cargando"
                                ? "Armando las rutas de los camiones…"
                                : "Simulación: camiones inventados yendo a los puertos. No es tránsito real."}
                        </p>
                    </>
                ) : mostrarTransito && !transitoCaido ? (
                    <Leyenda textos={["Fluido", "Lento", "Detenido"]} />
                ) : null}
            </footer>
        </div>
    );
}
