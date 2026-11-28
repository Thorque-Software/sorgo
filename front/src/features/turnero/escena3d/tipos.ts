import type { Turno } from "../engine/types";
import type { ClaveEstacion } from "./disposicion";

/** "ruta" es el tramo antes del lector; el resto son las paradas del camión en la planta. */
export type PasoDescarga = "ruta" | ClaveEstacion;

/** Vistas de cámara: cada paso del recorrido, la toma general y la batería de silos. */
export type VistaCamara = "general" | PasoDescarga | "silos";

export type LecturaHud = { etiqueta: string; valor: string };

/** Lugares del guion del pitch: el viaje empieza en el campo, antes de la ruta y de la planta. */
export type LugarGuion = "campo" | "tierra" | "anillo" | "playa" | PasoDescarga;

/** "seguir" acompaña al camión protagonista; "aerea" muestra todo el camino, del campo a la planta. */
export type VistaGuion = VistaCamara | "aerea" | "campo" | "tierra" | "anillo" | "playa" | "seguir";

/** Un cuadro del guion: la escena lleva al camión protagonista hasta ahí y deja el mundo en ese estado. */
export type EscenaGuion = {
    vista: VistaGuion;
    camionEn: LugarGuion;
    /** Segundos de viaje hasta camionEn a velocidad 1; 0 lo ubica ahí de una. */
    duracion: number;
    /** Lluvia y barro sobre el camino de tierra. */
    lluvia: boolean;
    /** Traza verde del ETA real sobre el camino. */
    lineaEta: boolean;
    /** Equipos esperando en la playa. */
    cola: number;
    anillo: "rojo" | "verde";
    /** "manual": una persona revisa los papeles con la barrera baja. "qr": el lector lee el turno y abre. */
    ingreso: "cerrado" | "manual" | "qr";
    /** Después del ingreso sigue por calado, balanza, volcadora y tara. */
    descarga: boolean;
};

export type EstadoMonitor3D = {
    paso: PasoDescarga | null;
    /** 0 a 1 dentro de la estación actual del camión que va adelante. */
    progreso: number;
    lectura: LecturaHud | null;
    turno: Turno | null;
    nivel: number;
    descargados: number;
    mensaje: string;
    /** false cuando el usuario tomó la cámara o pidió una vista fija. */
    camaraGuiada: boolean;
    /** En modo guion: el camión protagonista llegó y la acción del cuadro terminó. */
    escenaLista: boolean;
};

export type Controlador3D = {
    encolarTurno: (turno: Turno) => void;
    establecerTurnos: (turnos: Turno[]) => void;
    /** Encuadra la vista pedida aunque no haya un camión ahí; la cámara deja de seguir el recorrido. */
    irAEstacion: (vista: VistaCamara) => void;
    /** Devuelve la cámara al director, que sigue al camión de adelante. */
    reanudarRecorrido: () => void;
    /** La rueda del mouse acerca la cámara sólo cuando quien monta la escena lo habilita (pantalla completa). */
    establecerZoomConRueda: (activo: boolean) => void;
    cambiarVelocidad: () => number;
    establecerVelocidad: (velocidad: number) => void;
    /** Pasa al modo guion: deja el bucle libre de camiones y muestra sólo al protagonista. */
    reproducirEscena: (escena: EscenaGuion) => void;
    /** Vuelve la escena al estado en que arrancó, sin camiones en la planta. */
    reiniciar: () => void;
    acercar: () => void;
    alejar: () => void;
    pausar: (pausado: boolean) => void;
    destruir: () => void;
};

export type OpcionesMonitor3D = {
    nivelInicial: number;
    turnos: Turno[];
    onEstado: (estado: EstadoMonitor3D) => void;
    /** "liviana" baja resolución, sombras y polvo para una página pública que corre en cualquier equipo. */
    calidad?: "completa" | "liviana";
    /** Estado inicial del zoom con rueda; false deja la rueda y el scroll táctil a la página. */
    capturarRueda?: boolean;
    maxCamiones?: number;
    nombreAccesible?: string;
    onArrastre?: () => void;
    onContextoPerdido?: () => void;
};
