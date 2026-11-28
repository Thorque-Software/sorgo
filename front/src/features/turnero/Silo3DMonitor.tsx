import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Badge, BrandLockup, Button, Card, IconButton, SegmentedControl } from "../../design-system";
import { formatDate } from "../../lib/format";
import type { Turno } from "./engine/types";
import type { Controlador3D, EstadoMonitor3D, PasoDescarga, VistaCamara } from "./silo3DEscena";

type Props = {
    fecha: string;
    turnos: Turno[];
    nivelInicial: number;
    nombreSilo: string;
};

const PASOS: { etapa: PasoDescarga; etiqueta: string }[] = [
    { etapa: "ruta", etiqueta: "Llega por la ruta" },
    { etapa: "ingreso", etiqueta: "Muestra el QR en la garita" },
    { etapa: "calado", etiqueta: "Calado de la carga" },
    { etapa: "balanza", etiqueta: "Balanza: peso bruto" },
    { etapa: "volcadora", etiqueta: "Descarga en la volcadora" },
    { etapa: "tara", etiqueta: "Balanza: tara" },
    { etapa: "salida", etiqueta: "Sale con el ticket" }
];

const INDICE_PASO: Record<PasoDescarga, number> = {
    ruta: 0,
    ingreso: 1,
    calado: 2,
    balanza: 3,
    volcadora: 4,
    tara: 5,
    salida: 6
};

const VISTAS: { value: VistaCamara; label: string }[] = [
    { value: "general", label: "General" },
    { value: "ingreso", label: "Garita" },
    { value: "volcadora", label: "Descarga" },
    { value: "silos", label: "Silos" }
];

const TELEFONO = "(max-width: 767px)";
const VELOCIDAD_VISIBLE = new Intl.NumberFormat("es-AR");

const estadoInicial: EstadoMonitor3D = {
    paso: null,
    progreso: 0,
    lectura: null,
    turno: null,
    nivel: 0,
    descargados: 0,
    mensaje: "Esperando camión…",
    camaraGuiada: true,
    escenaLista: false
};

function useEsTelefono(): boolean {
    const [telefono, setTelefono] = useState(() => window.matchMedia(TELEFONO).matches);
    useEffect(() => {
        const medio = window.matchMedia(TELEFONO);
        const actualizar = () => setTelefono(medio.matches);
        medio.addEventListener("change", actualizar);
        return () => medio.removeEventListener("change", actualizar);
    }, []);
    return telefono;
}

// El mismo cartel que la historia de la landing: relleno plano y filete interior, como un cartel de ruta.
const cartel: CSSProperties = {
    background: "var(--asfalto-0)",
    borderRadius: "var(--radius-lg)",
    boxShadow: "var(--shadow-sm)",
    color: "var(--text-body)",
    padding: 5
};

const marco: CSSProperties = {
    border: "2.5px solid currentColor",
    borderRadius: "calc(var(--radius-lg) - 3px)",
    display: "flex",
    flexDirection: "column",
    gap: "var(--space-3)",
    padding: "var(--space-3) var(--space-4) var(--space-4)"
};

const barra: CSSProperties = {
    alignItems: "center",
    background: "var(--asfalto-0)",
    border: "1px solid var(--border-default)",
    borderRadius: "var(--radius-lg)",
    boxShadow: "var(--shadow-sm)",
    display: "flex",
    flexWrap: "wrap",
    gap: "var(--space-2)",
    padding: "var(--space-2)"
};

function fila(texto: string, valor: string): ReactNode {
    return (
        <div
            key={texto}
            style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "var(--space-3)",
                color: "var(--text-muted)",
                fontSize: "var(--text-xs)",
                lineHeight: "var(--leading-snug)"
            }}
        >
            <dt>{texto}</dt>
            <dd style={{ color: "var(--text-body)", fontFamily: "var(--font-mono)", fontWeight: "var(--weight-bold)", margin: 0 }}>
                {valor}
            </dd>
        </div>
    );
}

function PasoDelRecorrido({ etiqueta, estado }: { etiqueta: string; estado: "hecho" | "actual" | "falta" }) {
    const relleno = estado === "hecho" ? "var(--ruta-600)" : estado === "actual" ? "var(--senal-400)" : "transparent";
    const borde = estado === "hecho" ? "var(--ruta-600)" : estado === "actual" ? "var(--asfalto-900)" : "var(--border-strong)";
    return (
        <li
            aria-current={estado === "actual" ? "step" : undefined}
            style={{
                color: estado === "falta" ? "var(--text-muted)" : "var(--text-body)",
                fontSize: "var(--text-xs)",
                fontWeight: estado === "actual" ? "var(--weight-bold)" : "var(--weight-regular)",
                paddingBottom: "var(--space-1)",
                paddingLeft: "var(--space-5)",
                position: "relative"
            }}
        >
            <span
                aria-hidden="true"
                style={{
                    background: relleno,
                    border: `2px solid ${borde}`,
                    borderRadius: "var(--radius-pill)",
                    height: 10,
                    left: 2,
                    position: "absolute",
                    top: 4,
                    width: 10
                }}
            />
            {etiqueta}
        </li>
    );
}

function TarjetaDeEstado({ estado, nombreSilo }: { estado: EstadoMonitor3D; nombreSilo: string }) {
    const pasoActual = estado.paso ? INDICE_PASO[estado.paso] : -1;
    const turno = estado.turno;
    return (
        <section style={cartel} aria-label="Camión en planta">
            <div style={marco}>
                <BrandLockup height={20} />
                <div>
                    <h3
                        style={{
                            font: "var(--weight-bold) var(--text-lg) / var(--leading-tight) var(--font-display)",
                            margin: 0
                        }}
                    >
                        Recorrido del camión
                    </h3>
                    <span style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>{nombreSilo}</span>
                </div>
                <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
                    {PASOS.map((paso, indice) => (
                        <PasoDelRecorrido
                            key={paso.etapa}
                            etiqueta={paso.etiqueta}
                            estado={indice < pasoActual ? "hecho" : indice === pasoActual ? "actual" : "falta"}
                        />
                    ))}
                </ol>
                {estado.lectura ? (
                    <p
                        style={{
                            alignItems: "baseline",
                            background: "var(--asfalto-900)",
                            borderRadius: "var(--radius-sm)",
                            color: "var(--asfalto-0)",
                            display: "flex",
                            justifyContent: "space-between",
                            margin: 0,
                            padding: "var(--space-2) var(--space-3)"
                        }}
                    >
                        <span style={{ color: "var(--asfalto-300)", fontSize: "var(--text-xs)" }}>{estado.lectura.etiqueta}</span>
                        <b style={{ color: "var(--ruta-300)", font: "var(--weight-bold) var(--text-md) / 1 var(--font-mono)" }}>
                            {estado.lectura.valor}
                        </b>
                    </p>
                ) : null}
                <dl style={{ borderTop: "1px solid var(--border-subtle)", margin: 0, paddingTop: "var(--space-2)" }}>
                    {fila("Patente", turno?.patente ?? "—")}
                    {fila("Chofer", turno?.chofer ?? "—")}
                    {fila("Grano", turno?.grano ?? "—")}
                    {fila("Turno", turno ? `${turno.slotInicio} a ${turno.slotFin}` : "—")}
                    {fila("CTG", turno?.cpe ?? "—")}
                    {fila("Descargados hoy", String(estado.descargados))}
                    {fila("Nivel del silo", `${estado.nivel}%`)}
                </dl>
                <div
                    role="meter"
                    aria-label="Nivel del silo"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={estado.nivel}
                    style={{ background: "var(--surface-sunken)", borderRadius: "var(--radius-pill)", height: 8, overflow: "hidden" }}
                >
                    <div style={{ background: "var(--ruta-600)", height: "100%", transition: "width 240ms linear", width: `${estado.nivel}%` }} />
                </div>
                <p style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)", margin: 0 }}>{estado.mensaje}</p>
            </div>
        </section>
    );
}

export function Silo3DMonitor({ fecha, turnos, nivelInicial, nombreSilo }: Props) {
    const contenedorRef = useRef<HTMLDivElement>(null);
    const controladorRef = useRef<Controlador3D | null>(null);
    const procesadosRef = useRef(new Set<string>());
    const idsTurnosRef = useRef("");
    const turnosRef = useRef(turnos);
    const nivelInicialRef = useRef(nivelInicial);
    const [estado, setEstado] = useState(estadoInicial);
    const [velocidad, setVelocidad] = useState(1);
    const [vista, setVista] = useState<VistaCamara>("general");
    const telefono = useEsTelefono();
    // Arrastrar la cámara o elegir una vista corta el seguimiento: la escena es la que sabe si sigue al camión.
    const siguiendo = estado.camaraGuiada;

    function sincronizarTurnos(controlador: Controlador3D, lista: Turno[]): void {
        const ids = lista.map((turno) => turno.turnoId).join("|");
        if (ids !== idsTurnosRef.current) {
            idsTurnosRef.current = ids;
            controlador.establecerTurnos(lista);
        }
        const pendientes = lista.filter(
            (turno) => turno.estado === "INGRESADO" && !procesadosRef.current.has(turno.turnoId)
        );
        pendientes.forEach((turno) => {
            procesadosRef.current.add(turno.turnoId);
            controlador.encolarTurno(turno);
        });
    }

    useEffect(() => {
        const contenedor = contenedorRef.current;
        if (!contenedor) return;
        let cancelado = false;
        let controlador: Controlador3D | null = null;
        const mostrarSinVista = () =>
            setEstado({ ...estadoInicial, mensaje: "Este navegador no pudo abrir la vista 3D." });
        // three va en un chunk aparte: la pantalla del silo carga sin esperar la escena.
        void import("./silo3DEscena").then(({ crearMonitor3D }) => {
            if (cancelado) return;
            controlador = crearMonitor3D(contenedor, {
                nivelInicial: nivelInicialRef.current,
                turnos: turnosRef.current,
                nombreAccesible: "Planta de acopio en 3D: los camiones con turno pasan por la garita, el calado, la balanza y la descarga.",
                onEstado: setEstado
            });
            if (!controlador) {
                mostrarSinVista();
                return;
            }
            controladorRef.current = controlador;
            sincronizarTurnos(controlador, turnosRef.current);
        }, () => {
            if (!cancelado) mostrarSinVista();
        });
        return () => {
            cancelado = true;
            controlador?.destruir();
            controladorRef.current = null;
        };
    }, []);

    useEffect(() => {
        turnosRef.current = turnos;
        if (controladorRef.current) sincronizarTurnos(controladorRef.current, turnos);
    }, [turnos]);

    const seleccionarVista = (clave: string) => {
        const elegida = VISTAS.find((opcion) => opcion.value === clave)?.value ?? "general";
        controladorRef.current?.irAEstacion(elegida);
        setVista(elegida);
    };

    const alternarSeguimiento = () => {
        if (siguiendo) controladorRef.current?.irAEstacion(vista);
        else controladorRef.current?.reanudarRecorrido();
    };

    const cambiarVelocidad = () => {
        setVelocidad(controladorRef.current?.cambiarVelocidad() ?? 1);
    };

    const controles = (
        <div style={telefono ? { ...barra, border: 0, boxShadow: "none", padding: 0 } : barra} role="group" aria-label="Cámara">
            <SegmentedControl
                options={VISTAS}
                value={siguiendo ? undefined : vista}
                onChange={seleccionarVista}
                size="sm"
                aria-label="Vista de la cámara"
                style={{ width: "auto", flex: telefono ? "1 1 100%" : "0 0 auto" }}
            />
            <Button
                size="sm"
                variant={siguiendo ? "primary" : "secondary"}
                iconStart="truck"
                aria-pressed={siguiendo}
                onClick={alternarSeguimiento}
            >
                {siguiendo ? "Siguiendo camión" : "Seguir camión"}
            </Button>
            <Button size="sm" variant="secondary" iconStart="clock" onClick={cambiarVelocidad}>
                Velocidad {VELOCIDAD_VISIBLE.format(velocidad)}×
            </Button>
            <IconButton icon="plus" label="Acercar cámara" size="lg" onClick={() => controladorRef.current?.acercar()} />
            <IconButton icon="minus" label="Alejar cámara" size="lg" onClick={() => controladorRef.current?.alejar()} />
        </div>
    );

    return (
        <Card
            padded={false}
            title="Planta en 3D"
            subtitle={`${formatDate(`${fecha}T12:00:00`)}. Cada pase validado en la garita arranca el recorrido de un camión.`}
            actions={
                <Badge tone={estado.turno ? "success" : "neutral"} dot>
                    {estado.turno ? `En planta: ${estado.turno.patente}` : "Sin camión en planta"}
                </Badge>
            }
        >
            <div
                style={{
                    background: "var(--surface-sunken)",
                    height: telefono ? "clamp(280px, 48vh, 380px)" : "clamp(420px, 64vh, 620px)",
                    overflow: "hidden",
                    position: "relative",
                    width: "100%"
                }}
            >
                <div ref={contenedorRef} style={{ inset: 0, position: "absolute" }} />
                {telefono ? null : (
                    <>
                        <div
                            style={{
                                left: "var(--space-3)",
                                maxHeight: "calc(100% - var(--space-3) - 76px)",
                                overflow: "auto",
                                position: "absolute",
                                top: "var(--space-3)",
                                width: "min(280px, calc(100% - var(--space-6)))",
                                zIndex: 1
                            }}
                        >
                            <TarjetaDeEstado estado={estado} nombreSilo={nombreSilo} />
                        </div>
                        <div style={{ bottom: "var(--space-3)", left: "var(--space-3)", position: "absolute", right: "var(--space-3)", zIndex: 1 }}>
                            {controles}
                        </div>
                    </>
                )}
            </div>
            {telefono ? (
                <div style={{ display: "grid", gap: "var(--space-3)", padding: "var(--space-3)" }}>
                    {controles}
                    <TarjetaDeEstado estado={estado} nombreSilo={nombreSilo} />
                </div>
            ) : null}
        </Card>
    );
}
