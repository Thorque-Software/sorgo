import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { ComponentType, RefObject } from "react";
import { Button } from "../../design-system";
import type { EstadoMonitor3D } from "../turnero/escena3d/tipos";
import type { DescargaEscenaProps } from "./DescargaEscena";
import { DescargaBarra } from "./DescargaBarra";
import { DescargaCartel } from "./DescargaCartel";
import type { EstacionEnCurso } from "./DescargaCartel";
import { DescargaContadores } from "./DescargaContadores";
import { DescargaEstatica } from "./DescargaEstatica";
import { DescargaFuentes, NOTA_FUENTES } from "./DescargaFuentes";
import { usePantallaCompleta } from "./DescargaPantallaCompleta";
import { DescargaPoster } from "./DescargaPoster";
import { useReproductorGuion } from "./DescargaReproductor";
import { ESTACIONES, GUION } from "./guion";
import "./DescargaSeccion.css";

const TELEFONO = "(max-width: 767px)";
const MENOS_MOVIMIENTO = "(prefers-reduced-motion: reduce)";
// En pausa la escena no dibuja: después de un salto corre este rato para mostrar el cuadro nuevo y se vuelve a quedar quieta.
const CUADRO_EN_PAUSA_MS = 1500;

function EscenaNoDisponible({ onFallo }: DescargaEscenaProps) {
    useEffect(() => onFallo(), [onFallo]);
    return null;
}

// Si el chunk de three no llega (red mala en el campo), la historia se muestra sin 3D en vez de romper la página.
const EscenaDiferida = lazy<ComponentType<DescargaEscenaProps>>(() =>
    import("./DescargaEscena").then(
        (modulo) => ({ default: modulo.DescargaEscena }),
        () => ({ default: EscenaNoDisponible })
    )
);

function useCoincide(consulta: string): boolean {
    const [coincide, setCoincide] = useState(() => window.matchMedia(consulta).matches);
    useEffect(() => {
        const medio = window.matchMedia(consulta);
        const actualizar = () => setCoincide(medio.matches);
        medio.addEventListener("change", actualizar);
        return () => medio.removeEventListener("change", actualizar);
    }, [consulta]);
    return coincide;
}

/** "una vez": se queda en true después de la primera entrada, para no desmontar la escena al seguir scrolleando. */
function useEnPantalla(elemento: RefObject<Element | null>, margen: string, umbral: number, unaVez = false): boolean {
    const [visible, setVisible] = useState(false);
    useEffect(() => {
        const nodo = elemento.current;
        if (!nodo) return;
        const observador = new IntersectionObserver(
            ([entrada]) => {
                setVisible(entrada.isIntersecting);
                if (unaVez && entrada.isIntersecting) observador.disconnect();
            },
            { rootMargin: margen, threshold: umbral }
        );
        observador.observe(nodo);
        return () => observador.disconnect();
    }, [elemento, margen, umbral, unaVez]);
    return visible;
}

function usePestanaVisible(): boolean {
    const [visible, setVisible] = useState(() => document.visibilityState === "visible");
    useEffect(() => {
        const actualizar = () => setVisible(document.visibilityState === "visible");
        document.addEventListener("visibilitychange", actualizar);
        return () => document.removeEventListener("visibilitychange", actualizar);
    }, []);
    return visible;
}

/** Sólo en desarrollo: ?guion=5 monta la escena, salta al paso 5 y lo deja en pausa para sacarle una captura. */
function leerPasoDeDesarrollo(): number | null {
    if (!import.meta.env.DEV) return null;
    const valor = Number(new URLSearchParams(window.location.search).get("guion"));
    return Number.isInteger(valor) && valor >= 1 && valor <= GUION.length ? valor - 1 : null;
}

function estacionDe(estado: EstadoMonitor3D | null): EstacionEnCurso | null {
    if (!estado?.paso || estado.paso === "ruta") return null;
    return { ...ESTACIONES[estado.paso], lectura: estado.lectura };
}

function EscenarioGuiado({ onSin3d }: { onSin3d: () => void }) {
    const escenarioRef = useRef<HTMLDivElement>(null);
    const [pasoDeDesarrollo] = useState(leerPasoDeDesarrollo);
    const [menosMovimiento] = useState(() => window.matchMedia(MENOS_MOVIMIENTO).matches);
    const [montadaAMano, setMontadaAMano] = useState(pasoDeDesarrollo !== null);
    const [arrancadaAMano, setArrancadaAMano] = useState(false);
    const [listo, setListo] = useState(false);
    const [estadoEscena, setEstadoEscena] = useState<EstadoMonitor3D | null>(null);
    const [fuentesAbiertas, setFuentesAbiertas] = useState(false);
    const [claveQuieta, setClaveQuieta] = useState("");
    const cerca = useEnPantalla(escenarioRef, "400px 0px", 0, true);
    const aLaVista = useEnPantalla(escenarioRef, "0px", 0.35);
    const pestanaVisible = usePestanaVisible();
    const enfocarBoton = useCallback((boton: string) => {
        escenarioRef.current?.querySelector<HTMLButtonElement>(`[data-boton="${boton}"]`)?.focus();
    }, []);
    const devolverFocoAPantalla = useCallback(() => enfocarBoton("pantalla-completa"), [enfocarBoton]);
    const pantalla = usePantallaCompleta(escenarioRef, devolverFocoAPantalla);
    // La escena se baja un poco antes de entrar en pantalla; con movimiento reducido espera al botón.
    const montada = montadaAMano || (cerca && !menosMovimiento);

    const [estado, despachar] = useReproductorGuion({
        pasos: GUION,
        indiceInicial: pasoDeDesarrollo ?? 0,
        reproducirAlInicio: pasoDeDesarrollo === null && !menosMovimiento,
        activo: listo && (aLaVista || pantalla.activa) && pestanaVisible,
        escenaLista: estadoEscena?.escenaLista ?? false
    });
    const paso = GUION[estado.indice];

    useEffect(() => {
        if (pasoDeDesarrollo !== null) escenarioRef.current?.scrollIntoView({ block: "end" });
    }, [pasoDeDesarrollo]);

    // El botón de arranque desaparece al tocarlo: el foco pasa a Pausar en vez de caer al body.
    useEffect(() => {
        if (listo && arrancadaAMano) enfocarBoton("reproducir");
    }, [listo, arrancadaAMano, enfocarBoton]);

    const claveDelCuadro = `${listo}-${estado.version}`;
    const mostrandoCuadro = listo && !estado.reproduciendo && estado.cuadroPendiente && claveQuieta !== claveDelCuadro;
    useEffect(() => {
        if (!mostrandoCuadro) return;
        const id = window.setTimeout(() => setClaveQuieta(claveDelCuadro), CUADRO_EN_PAUSA_MS);
        return () => window.clearTimeout(id);
    }, [mostrandoCuadro, claveDelCuadro]);

    const alListo = useCallback(() => setListo(true), []);
    const alFallar = useCallback(() => onSin3d(), [onSin3d]);
    const alEstado = useCallback((nuevo: EstadoMonitor3D) => setEstadoEscena(nuevo), []);

    const arrancar = () => {
        setArrancadaAMano(true);
        setMontadaAMano(true);
        despachar({ tipo: "reproducir" });
    };

    const esperandoArranque = menosMovimiento && !montada;

    return (
        <div
            ref={escenarioRef}
            className="descarga__escenario"
            data-fija={pantalla.fija || undefined}
            role="region"
            aria-label="Historia del camión en 3D"
        >
            <DescargaPoster oculto={listo} />
            {montada ? (
                <Suspense fallback={null}>
                    <EscenaDiferida
                        escena={paso.escena}
                        llegada={estado.llegada}
                        version={estado.version}
                        pausado={!estado.reproduciendo && !mostrandoCuadro}
                        velocidad={estado.velocidad}
                        zoomConRueda={pantalla.activa}
                        onEstado={alEstado}
                        onListo={alListo}
                        onFallo={alFallar}
                    />
                </Suspense>
            ) : null}
            {esperandoArranque ? (
                <div className="descarga__arranque">
                    <Button size="lg" iconStart="play" onClick={arrancar}>
                        Ver la historia
                    </Button>
                </div>
            ) : (
                <div className="descarga__hud">
                    <div className="descarga__hud-cartel">
                        {fuentesAbiertas ? (
                            <section id="descarga-fuentes" className="descarga-panel-fuentes" aria-label="Fuentes y supuestos">
                                <h3>Fuentes y supuestos</h3>
                                <DescargaFuentes />
                                <p className="descarga-fuentes__nota">{NOTA_FUENTES}</p>
                            </section>
                        ) : (
                            <DescargaCartel
                                paso={paso}
                                numero={estado.indice + 1}
                                total={GUION.length}
                                estacion={paso.escena.descarga ? estacionDe(estadoEscena) : null}
                            />
                        )}
                    </div>
                    <div className="descarga__hud-contadores">
                        <DescargaContadores paso={paso} inmediato={menosMovimiento} />
                    </div>
                    <div className="descarga__hud-barra">
                        <DescargaBarra
                            estado={estado}
                            despachar={despachar}
                            fuentesAbiertas={fuentesAbiertas}
                            onFuentes={() => setFuentesAbiertas((abiertas) => !abiertas)}
                            pantallaCompleta={pantalla.activa}
                            onPantallaCompleta={pantalla.alternar}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

export function DescargaSeccion() {
    const telefono = useCoincide(TELEFONO);
    const [sin3d, setSin3d] = useState(false);
    const alSin3d = useCallback(() => setSin3d(true), []);
    // En el celular three no se descarga nunca: la historia se lee como texto.
    if (telefono || sin3d) return <DescargaEstatica />;
    return <EscenarioGuiado onSin3d={alSin3d} />;
}
