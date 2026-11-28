import { api } from "./client";
import type { ConfiguracionDia, EstadoTurnero, Turno, ViajeHabilitado } from "../features/turnero/engine/types";

// Contrato de `/silos/mio` (back/src/modules/turnero): la portería del silo
// de la cuenta logueada. El back es el que asigna y guarda; acá sólo se pide.
type Respuesta<T> = { success: true; message?: string; data: T };
type ConTurno = { estado: EstadoTurnero; turno: Turno };

export const getEstadoTurnero = (): Promise<Respuesta<EstadoTurnero>> => api.get("/silos/mio");

export type CamionEntrante = {
    parada: number;
    estado: "pendiente" | "en_camino" | "llegado";
    kg: number | null;
    patente: string;
    chofer: string;
    turno: string | null;
    fechaTurno: string | null;
};

export type StockDelSilo = {
    nombre: string;
    capacidadKg: number;
    stockKg: number;
    entranteKg: number;
    camiones: CamionEntrante[];
};

export const getStockSilo = (): Promise<Respuesta<StockDelSilo>> => api.get("/silos/mio/stock");

export const configurarDiaTurnero = (fecha: string, cambios: Partial<ConfiguracionDia>): Promise<Respuesta<EstadoTurnero>> =>
    api.put(`/silos/mio/dias/${fecha}`, cambios);

export const asignarTurnoManual = (viaje: Omit<ViajeHabilitado, "siloId">): Promise<Respuesta<ConTurno>> =>
    api.post("/silos/mio/turnos", viaje);

export const reprogramarTurno = (turnoId: string, minutos: number): Promise<Respuesta<ConTurno>> =>
    api.post(`/silos/mio/turnos/${encodeURIComponent(turnoId)}/reprogramar`, { minutos });

export const validarIngresoTurno = (codigo: string): Promise<Respuesta<ConTurno>> => api.post("/silos/mio/ingresos", { codigo });
