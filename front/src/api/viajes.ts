import { api } from "./client";

// Contrato de `GET /viajes/actual` (back/src/modules/viaje/viaje.service.ts).
export type EstimacionTramo = {
    distanciaMetros: number;
    duracionSegundos: number;
    demoraTransitoSegundos: number;
    llegada: string;
};

export type DestinoViaje = EstimacionTramo & {
    id: number;
    orden: number;
    nombre: string;
    lat: number;
    lon: number;
};

export type ViajeActual = {
    id: number;
    estado: "planificado" | "en_curso" | "finalizado" | "cancelado";
    ctg: string | null;
    salidaPrevista: string;
    vehiculo: { patenteTractor: string; patenteAcoplado: string };
    origen: { nombre: string; lat: number; lon: number };
    // "osrm" significa que el estimado no tiene tránsito en vivo: la pantalla
    // tiene que decirlo para no prometer algo que no calculó.
    fuente: "tomtom" | "osrm";
    total: EstimacionTramo;
    geometria: [number, number][];
    destinos: DestinoViaje[];
};

export const getViajeActual = (): Promise<{ success: true; data: ViajeActual }> => api.get("/viajes/actual");
