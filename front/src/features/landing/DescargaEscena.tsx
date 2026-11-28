import { useEffect, useRef } from "react";
import type { Grano, Turno } from "../turnero/engine/types";
import { crearMonitor3D } from "../turnero/silo3DEscena";
import type { Controlador3D, PasoDescarga, VistaCamara } from "../turnero/silo3DEscena";

export type VistaLanding = "guiada" | "general" | "libre";

export type DescargaEscenaProps = {
    pausado: boolean;
    vista: VistaLanding;
    onPaso: (paso: PasoDescarga | null) => void;
    onListo: () => void;
    onFallo: () => void;
    onArrastre: () => void;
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
    darsena: indice,
    qrToken: `demo-qr-${indice}`,
    estado: "ASIGNADO",
    etaMinutos: 0,
    horaLlegadaEstimada: "09:00",
    diaLlegada: 0,
    reprogramaciones: 0,
    historial: []
}));

const VISTA_POR_PASO: Record<PasoDescarga, VistaCamara> = {
    arrive: "a",
    scan: "a",
    calado: "a",
    bruto: "a",
    wait: "a",
    gate: "i",
    enter: "i",
    unload: "i",
    tara: "t",
    leave: "t"
};

function vistaDeCamara(vista: VistaLanding, paso: PasoDescarga | null): VistaCamara | null {
    if (vista === "libre") return null;
    if (vista === "general" || !paso) return "g";
    return VISTA_POR_PASO[paso];
}

export function DescargaEscena({ pausado, vista, onPaso, onListo, onFallo, onArrastre }: DescargaEscenaProps) {
    const contenedorRef = useRef<HTMLDivElement>(null);
    const controladorRef = useRef<Controlador3D | null>(null);
    const vistaRef = useRef(vista);
    const pasoRef = useRef<PasoDescarga | null>(null);
    const camaraAplicadaRef = useRef<VistaCamara | null>(null);

    // La cámara se mueve sólo cuando cambia de estación: reaplicar la misma vista pisaría el zoom del usuario.
    function aplicarCamara(): void {
        const siguiente = vistaDeCamara(vistaRef.current, pasoRef.current);
        if (!siguiente || siguiente === camaraAplicadaRef.current || !controladorRef.current) return;
        camaraAplicadaRef.current = siguiente;
        controladorRef.current.establecerVista(siguiente);
    }

    useEffect(() => {
        const contenedor = contenedorRef.current;
        if (!contenedor) return;
        const controlador = crearMonitor3D(contenedor, {
            nivelInicial: 35,
            turnos: TURNOS_DEMO,
            calidad: "liviana",
            capturarRueda: false,
            recorridoCompleto: true,
            maxCamiones: 1,
            nombreAccesible:
                "Animación 3D de una planta de acopio: un camión pasa por portería, calado, balanza, descarga en el silo y tara.",
            onArrastre,
            onContextoPerdido: onFallo,
            onEstado: (estado) => {
                pasoRef.current = estado.paso;
                onPaso(estado.paso);
                aplicarCamara();
            }
        });
        if (!controlador) {
            onFallo();
            return;
        }
        controladorRef.current = controlador;
        camaraAplicadaRef.current = "g";
        aplicarCamara();
        onListo();
        return () => {
            controlador.destruir();
            controladorRef.current = null;
        };
        // aplicarCamara lee sólo refs; los avisos llegan estables desde DescargaSeccion.
    }, [onPaso, onListo, onFallo, onArrastre]);

    useEffect(() => {
        controladorRef.current?.pausar(pausado);
    }, [pausado]);

    useEffect(() => {
        vistaRef.current = vista;
        // Elegir una vista es un pedido explícito: vuelve a encuadrar aunque el usuario haya girado la cámara.
        camaraAplicadaRef.current = null;
        aplicarCamara();
    }, [vista]);

    return <div ref={contenedorRef} className="descarga__lienzo" />;
}
