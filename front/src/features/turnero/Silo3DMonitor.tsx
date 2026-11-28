import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Badge, BrandLockup, Button, Card, IconButton } from "../../design-system";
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
    { etapa: "arrive", etiqueta: "Llegada al acceso" },
    { etapa: "scan", etiqueta: "Escaneo del QR" },
    { etapa: "wait", etiqueta: "Barrera abierta" },
    { etapa: "gate", etiqueta: "Ingreso a la nave" },
    { etapa: "unload", etiqueta: "Descarga a 45°" }
];

const INDICE_PASO: Record<PasoDescarga, number> = {
    arrive: 0,
    scan: 1,
    calado: 1,
    bruto: 1,
    wait: 1,
    gate: 2,
    enter: 3,
    unload: 4,
    tara: 5,
    leave: 5
};

const VISTAS: { clave: VistaCamara; etiqueta: string }[] = [
    { clave: "g", etiqueta: "General" },
    { clave: "a", etiqueta: "Acceso QR" },
    { clave: "i", etiqueta: "Ingreso" }
];

const estadoInicial: EstadoMonitor3D = {
    paso: null,
    turno: null,
    nivel: 0,
    descargados: 0,
    mensaje: "Esperando camión…"
};

function fila(texto: string, valor: string): ReactNode {
    return (
        <div
            style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "var(--space-3)",
                color: "var(--text-muted)",
                fontFamily: "var(--font-body)",
                fontSize: "var(--text-xs)",
                lineHeight: "var(--leading-snug)"
            }}
        >
            <span>{texto}</span>
            <strong style={{ color: "var(--text-body)", fontFamily: "var(--font-mono)" }}>{valor}</strong>
        </div>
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
    const [vista, setVista] = useState<VistaCamara>("g");
    const [siguiendo, setSiguiendo] = useState(false);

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

    const seleccionarVista = (clave: VistaCamara) => {
        controladorRef.current?.establecerVista(clave);
        setVista(clave);
        setSiguiendo(false);
    };

    const alternarSeguimiento = () => {
        const activo = controladorRef.current?.alternarSeguimiento() ?? false;
        setSiguiendo(activo);
    };

    const cambiarVelocidad = () => {
        const siguiente = controladorRef.current?.cambiarVelocidad() ?? 1;
        setVelocidad(siguiente);
    };

    const pasoActual = estado.paso ? INDICE_PASO[estado.paso] : -1;

    return (
        <Card
            padded={false}
            title="Vista 3D de Planta y Descarga en Silo"
            subtitle={`${formatDate(`${fecha}T12:00:00`)} · cada pase validado en portería inicia el recorrido del camión.`}
            actions={
                <Badge tone={estado.turno ? "success" : "neutral"} dot>
                    {estado.turno ? `En planta · ${estado.turno.patente}` : "Sin camión activo"}
                </Badge>
            }
        >
            <div
                style={{
                    background: "var(--surface-sunken)",
                    height: "clamp(360px, 56vh, 560px)",
                    overflow: "hidden",
                    position: "relative",
                    width: "100%"
                }}
            >
                <div ref={contenedorRef} style={{ inset: 0, position: "absolute" }} />

                <div
                    style={{
                        background: "var(--surface-card)",
                        border: "1px solid var(--border-default)",
                        borderRadius: "var(--radius-lg)",
                        boxShadow: "var(--shadow-lg)",
                        color: "var(--text-body)",
                        display: "flex",
                        flexDirection: "column",
                        gap: "var(--space-3)",
                        left: "var(--space-3)",
                        maxHeight: "calc(100% - var(--space-12))",
                        overflow: "auto",
                        padding: "var(--space-4)",
                        position: "absolute",
                        top: "var(--space-3)",
                        width: "min(268px, calc(100% - var(--space-8)))",
                        zIndex: 1
                    }}
                >
                    <BrandLockup height={20} />
                    <div>
                        <h3
                            style={{
                                fontFamily: "var(--font-display)",
                                fontSize: "var(--text-md)",
                                fontWeight: "var(--weight-bold)",
                                lineHeight: "var(--leading-tight)",
                                margin: 0
                            }}
                        >
                            Acceso y recepción
                        </h3>
                        <span style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>
                            Control con QR · {nombreSilo}
                        </span>
                    </div>

                    <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
                        {PASOS.map((paso, indice) => {
                            const completo = indice < pasoActual;
                            const actual = indice === pasoActual;
                            return (
                                <li
                                    key={paso.etapa}
                                    style={{
                                        color: completo || actual ? "var(--text-body)" : "var(--text-muted)",
                                        fontFamily: "var(--font-body)",
                                        fontSize: "var(--text-xs)",
                                        fontWeight: actual ? "var(--weight-bold)" : "var(--weight-regular)",
                                        paddingBottom: "var(--space-1)",
                                        paddingLeft: "var(--space-5)",
                                        position: "relative"
                                    }}
                                >
                                    <span
                                        style={{
                                            background: completo
                                                ? "var(--ruta-600)"
                                                : actual
                                                  ? "var(--senal-400)"
                                                  : "transparent",
                                            border: `2px solid ${
                                                completo
                                                    ? "var(--ruta-600)"
                                                    : actual
                                                      ? "var(--senal-500)"
                                                      : "var(--border-default)"
                                            }`,
                                            borderRadius: "var(--radius-pill)",
                                            height: 10,
                                            left: 2,
                                            position: "absolute",
                                            top: 4,
                                            width: 10
                                        }}
                                    />
                                    {paso.etiqueta}
                                </li>
                            );
                        })}
                    </ol>

                    <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "var(--space-2)" }}>
                        {fila("Patente", estado.turno?.patente ?? "—")}
                        {fila("Chofer", estado.turno?.chofer ?? "—")}
                        {fila("Producto", estado.turno?.grano ?? "—")}
                        {fila(
                            "Ventana",
                            estado.turno ? `${estado.turno.slotInicio} - ${estado.turno.slotFin}` : "—"
                        )}
                        {fila("N° CTG", estado.turno?.cpe ?? "—")}
                        {fila("Descargados", String(estado.descargados))}
                        <div
                            style={{
                                background: "var(--surface-sunken)",
                                borderRadius: "var(--radius-pill)",
                                height: 10,
                                marginTop: "var(--space-2)",
                                overflow: "hidden"
                            }}
                        >
                            <div
                                style={{
                                    background: "var(--senal-400)",
                                    height: "100%",
                                    transition: "width 240ms linear",
                                    width: `${estado.nivel}%`
                                }}
                            />
                        </div>
                        {fila("Nivel del silo", `${estado.nivel}%`)}
                    </div>

                    <p
                        style={{
                            color: "var(--text-muted)",
                            fontFamily: "var(--font-body)",
                            fontSize: "var(--text-xs)",
                            fontStyle: "italic",
                            margin: 0
                        }}
                    >
                        {estado.mensaje}
                    </p>
                </div>

                <div
                    style={{
                        bottom: "var(--space-3)",
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "var(--space-2)",
                        justifyContent: "center",
                        left: "50%",
                        position: "absolute",
                        transform: "translateX(-50%)",
                        width: "calc(100% - var(--space-8))",
                        zIndex: 1
                    }}
                >
                    {VISTAS.map((opcion) => (
                        <Button
                            key={opcion.clave}
                            size="sm"
                            variant={vista === opcion.clave && !siguiendo ? "primary" : "secondary"}
                            onClick={() => seleccionarVista(opcion.clave)}
                        >
                            {opcion.etiqueta}
                        </Button>
                    ))}
                    <Button
                        size="sm"
                        variant={siguiendo ? "accent" : "secondary"}
                        iconStart="truck"
                        onClick={alternarSeguimiento}
                    >
                        {siguiendo ? "Siguiendo camión" : "Seguir camión"}
                    </Button>
                    <Button size="sm" variant="secondary" iconStart="clock" onClick={cambiarVelocidad}>
                        Velocidad ×{velocidad}
                    </Button>
                    <IconButton
                        icon="plus"
                        label="Acercar cámara"
                        size="sm"
                        variant="outline"
                        onClick={() => controladorRef.current?.acercar()}
                    />
                    <IconButton
                        icon="minus"
                        label="Alejar cámara"
                        size="sm"
                        variant="outline"
                        onClick={() => controladorRef.current?.alejar()}
                    />
                </div>
            </div>
        </Card>
    );
}
