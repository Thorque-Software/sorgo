import { api } from "./client";
import type { EstadoViaje, ViajeResumen } from "./viajes";

// Contrato de `/transporte` (back/src/modules/transporte).
export type SemaforoLegajo = "verde" | "amarillo" | "rojo" | "en_revision" | "sin_legajo";
export type EstadoCamionero = "en_viaje" | "disponible" | "sin_viajes";

export type ResumenTransporte = {
    fecha: string;
    camioneros: { total: number } & Partial<Record<EstadoCamionero, number>>;
    viajes: { salidasHoy: number } & Partial<Record<EstadoViaje, number>>;
    turnosHoy: Partial<Record<"ASIGNADO" | "INGRESADO", number>>;
    legajos: Partial<Record<SemaforoLegajo, number>>;
    proximos: ViajeResumen[];
};

export type OpcionesDeViaje = {
    choferes: { id: number; nombre: string; apellido: string; estado: EstadoCamionero }[];
    vehiculos: { id: number; patenteTractor: string; patenteAcoplado: string }[];
    acopios: { id: string; nombre: string }[];
    silos: { id: number; nombre: string }[];
};

export type Grano = "Sorgo" | "Soja" | "Maiz" | "Trigo";

export type NuevoViaje = {
    chofer: number;
    vehiculo: number;
    origen: string;
    destinos: { silo: number; kg: number }[];
    salidaPrevista: string;
    ctg: string;
    grano: Grano;
};

export const getResumenTransporte = (): Promise<{ data: ResumenTransporte }> => api.get("/transporte/resumen");

export const getOpcionesDeViaje = (): Promise<{ data: OpcionesDeViaje }> => api.get("/transporte/opciones");

export const crearViaje = (viaje: NuevoViaje): Promise<{ message: string; data: { id: number } }> => api.post("/transporte/viajes", viaje);
