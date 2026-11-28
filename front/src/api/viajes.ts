import { api } from "./client";

// Contrato de `/viajes` (back/src/modules/viaje/viaje.service.ts).
export type EstimacionTramo = {
    distanciaMetros: number;
    duracionSegundos: number;
    demoraTransitoSegundos: number;
    llegada: string;
};

export type EstadoViaje = "planificado" | "en_curso" | "finalizado" | "cancelado";
export type EstadoParada = "pendiente" | "en_camino" | "llegado" | "completado";

type DatosDelViaje = {
    id: number;
    chofer: string;
    estado: EstadoViaje;
    ctg: string | null;
    salidaPrevista: string;
    salidaReal: string | null;
    vehiculo: { patenteTractor: string; patenteAcoplado: string };
    origen: { nombre: string; lat: number; lon: number };
};

// El turno que el silo le dio a una parada (back/src/modules/turnero). Fecha
// y horas en hora de Argentina, como las maneja el turnero.
export type TurnoDeParada = {
    silo: string;
    fecha: string;
    slotInicio: string;
    slotFin: string;
    darsena: number;
    estado: "ASIGNADO" | "INGRESADO";
    qrToken: string;
    reprogramaciones: number;
};

export type ViajeResumen = DatosDelViaje & {
    destinos: { id: number; orden: number; nombre: string; estado: EstadoParada; kgADescargar: number | null; turno: TurnoDeParada | null }[];
    paradasCompletadas: number;
    terminadoEn: string | null;
};

export type DestinoViaje = {
    id: number;
    orden: number;
    nombre: string;
    lat: number;
    lon: number;
    estado: EstadoParada;
    llegadaReal: string | null;
    completadoEn: string | null;
    // Kilos que baja el camión en esta parada.
    kgADescargar: number | null;
    // Sólo las paradas que faltan tienen estimado: las cerradas muestran su hora real.
    estimacion: EstimacionTramo | null;
    tieneTurnero: boolean;
    turno: TurnoDeParada | null;
    // Por qué no hay turno o no se pudo mover (sin cupo, día cerrado).
    avisoTurno: string | null;
};

export type PasoViaje =
    | { clave: string; tipo: "salir" }
    | { clave: string; tipo: "llegar" | "completar"; destino: { id: number; nombre: string } };

export type RutaPendiente = {
    // "osrm" significa que el estimado no tiene tránsito en vivo: la pantalla
    // tiene que decirlo para no prometer algo que no calculó.
    fuente: "tomtom" | "osrm";
    partida: string;
    total: EstimacionTramo;
    geometria: [number, number][];
};

export type ViajeDetalle = DatosDelViaje & {
    siguientePaso: PasoViaje | null;
    // null cuando no queda nada por rutear: parado en la última parada o viaje terminado.
    ruta: RutaPendiente | null;
    destinos: DestinoViaje[];
};

export const getViajes = (): Promise<{ success: true; data: ViajeResumen[] }> => api.get("/viajes");

export const getViaje = (id: number): Promise<{ success: true; data: ViajeDetalle }> => api.get(`/viajes/${id}`);

export type ResultadoAvance = { paso: string; viajeFinalizado: boolean };

export const avanzarViaje = (id: number, paso: string): Promise<{ success: true; message: string; data: ResultadoAvance }> =>
    api.post(`/viajes/${id}/avanzar`, { paso });
