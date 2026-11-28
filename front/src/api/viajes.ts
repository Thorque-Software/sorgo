import { api } from "./client";

// Contrato de `GET /viajes/actual` (back/src/modules/viaje/viaje.service.ts).
export type EstimacionTramo = {
    distanciaMetros: number;
    duracionSegundos: number;
    demoraTransitoSegundos: number;
    llegada: string;
};

export type EstadoParada = "pendiente" | "en_camino" | "llegado" | "completado";

export type DestinoViaje = {
    id: number;
    orden: number;
    nombre: string;
    lat: number;
    lon: number;
    estado: EstadoParada;
    llegadaReal: string | null;
    completadoEn: string | null;
    // Sólo las paradas que faltan tienen estimado: las cerradas muestran su hora real.
    estimacion: EstimacionTramo | null;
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

export type ViajeActual = {
    id: number;
    estado: "planificado" | "en_curso" | "finalizado" | "cancelado";
    ctg: string | null;
    salidaPrevista: string;
    salidaReal: string | null;
    vehiculo: { patenteTractor: string; patenteAcoplado: string };
    origen: { nombre: string; lat: number; lon: number };
    siguientePaso: PasoViaje | null;
    // null cuando el camión está parado en su última parada: no queda nada por rutear.
    ruta: RutaPendiente | null;
    destinos: DestinoViaje[];
};

export const getViajeActual = (): Promise<{ success: true; data: ViajeActual }> => api.get("/viajes/actual");

export type ResultadoAvance = { paso: string; viajeFinalizado: boolean };

export const avanzarViaje = (paso: string): Promise<{ success: true; message: string; data: ResultadoAvance }> =>
    api.post("/viajes/actual/avanzar", { paso });
