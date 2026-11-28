import { useEffect, useRef } from "react";
import type { Grano, Turno } from "../turnero/engine/types";
import type { EscenaGuion } from "../turnero/escena3d/tipos";
import { crearMonitor3D } from "../turnero/silo3DEscena";
import type { Controlador3D, EstadoMonitor3D } from "../turnero/silo3DEscena";
import type { Llegada, Velocidad } from "./guionReproductor";

export type DescargaEscenaProps = {
    escena: EscenaGuion;
    llegada: Llegada;
    /** Cambia con cada paso: el mismo cuadro se vuelve a mandar al repetir un paso. */
    version: number;
    pausado: boolean;
    velocidad: Velocidad;
    zoomConRueda: boolean;
    onEstado: (estado: EstadoMonitor3D) => void;
    onListo: () => void;
    onFallo: () => void;
};

const GRANOS_DEMO: Grano[] = ["Sorgo", "Soja", "Maiz", "Trigo"];

// Turnos inventados para la animación: la landing no tiene un silo real detrás.
const TURNOS_DEMO: Turno[] = GRANOS_DEMO.map((grano, indice) => ({
    turnoId: `demo-${indice}`,
    cpe: String(10100000000 + indice),
    chofer: "Chofer de ejemplo",
    patente: `AB ${100 + indice} CD`,
    grano,
    siloId: "demo",
    fecha: "2026-01-01",
    fechaSalidaCPE: "2026-01-01",
    horaSalidaCPE: "08:00",
    slotInicio: "09:00",
    slotFin: "09:30",
    darsena: indice + 1,
    qrToken: `demo-qr-${indice}`,
    estado: "ASIGNADO",
    etaMinutos: 0,
    horaLlegadaEstimada: "09:00",
    diaLlegada: 0,
    reprogramaciones: 0,
    historial: []
}));

const NOMBRE_ACCESIBLE =
    "Animación 3D del viaje de un camión con granos: sale del campo, cruza un camino de tierra, pasa el anillo de 30 km, espera en la playa, entra por la garita y descarga en la planta.";

function mostrarCuadro(controlador: Controlador3D, escena: EscenaGuion, llegada: Llegada): void {
    if (llegada === "reinicio") controlador.reiniciar();
    controlador.reproducirEscena(llegada === "avance" ? escena : { ...escena, duracion: 0 });
}

export function DescargaEscena(props: DescargaEscenaProps) {
    const { version, pausado, velocidad, zoomConRueda, onEstado, onListo, onFallo } = props;
    const contenedorRef = useRef<HTMLDivElement>(null);
    const controladorRef = useRef<Controlador3D | null>(null);
    const ultimoRef = useRef(props);
    useEffect(() => {
        ultimoRef.current = props;
    });

    useEffect(() => {
        const contenedor = contenedorRef.current;
        if (!contenedor) return;
        const controlador = crearMonitor3D(contenedor, {
            nivelInicial: 35,
            turnos: TURNOS_DEMO,
            calidad: "liviana",
            capturarRueda: false,
            maxCamiones: 2,
            nombreAccesible: NOMBRE_ACCESIBLE,
            onContextoPerdido: onFallo,
            onEstado
        });
        if (!controlador) {
            onFallo();
            return;
        }
        controladorRef.current = controlador;
        const inicial = ultimoRef.current;
        controlador.establecerVelocidad(inicial.velocidad);
        mostrarCuadro(controlador, inicial.escena, "salto");
        onListo();
        return () => {
            controlador.destruir();
            controladorRef.current = null;
        };
    }, [onEstado, onListo, onFallo]);

    useEffect(() => {
        const controlador = controladorRef.current;
        // El cuadro inicial ya lo mandó el montaje; desde ahí, cada versión es un paso nuevo.
        // escena y llegada se leen del ref: como dependencias reenviarían el cuadro en cada render.
        if (!controlador || version === 0) return;
        mostrarCuadro(controlador, ultimoRef.current.escena, ultimoRef.current.llegada);
    }, [version]);

    useEffect(() => {
        controladorRef.current?.pausar(pausado);
    }, [pausado]);

    useEffect(() => {
        controladorRef.current?.establecerVelocidad(velocidad);
    }, [velocidad]);

    useEffect(() => {
        controladorRef.current?.establecerZoomConRueda(zoomConRueda);
    }, [zoomConRueda]);

    return <div ref={contenedorRef} className="descarga__lienzo" />;
}
