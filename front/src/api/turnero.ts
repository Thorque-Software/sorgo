import { api } from "./client";
import type { ConfiguracionDia, EstadoTurnero, Turno, ViajeHabilitado } from "../features/turnero/engine/types";

// Contrato de `/silos/mio` (back/src/modules/turnero): la portería del silo
// de la cuenta logueada. El back es el que asigna y guarda; acá sólo se pide.
type Respuesta<T> = { success: true; message?: string; data: T };
type ConTurno = { estado: EstadoTurnero; turno: Turno };

export const getEstadoTurnero = (): Promise<Respuesta<EstadoTurnero>> => api.get("/silos/mio");

export const configurarDiaTurnero = (fecha: string, cambios: Partial<ConfiguracionDia>): Promise<Respuesta<EstadoTurnero>> =>
    api.put(`/silos/mio/dias/${fecha}`, cambios);

export const asignarTurnoManual = (viaje: Omit<ViajeHabilitado, "siloId">): Promise<Respuesta<ConTurno>> =>
    api.post("/silos/mio/turnos", viaje);

export const reprogramarTurno = (turnoId: string, minutos: number): Promise<Respuesta<ConTurno>> =>
    api.post(`/silos/mio/turnos/${encodeURIComponent(turnoId)}/reprogramar`, { minutos });

export const validarIngresoTurno = (codigo: string): Promise<Respuesta<ConTurno>> => api.post("/silos/mio/ingresos", { codigo });
