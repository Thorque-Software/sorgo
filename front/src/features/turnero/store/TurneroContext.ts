import { createContext } from "react";
import type { ConfiguracionDia, EstadoTurnero, ViajeHabilitado } from "../engine/types";

export type FeedbackTurnero = { tono: "success" | "error"; mensaje: string } | null;

export type AccionTurnero =
    | { tipo: "asignar"; viaje: ViajeHabilitado }
    | { tipo: "reprogramar"; turnoId: string; minutos: number }
    | { tipo: "validar"; identificador: string }
    | { tipo: "configurarDia"; fecha: string; cambios: Partial<ConfiguracionDia> };

export type TurneroContexto = {
    estado: EstadoTurnero;
    feedback: FeedbackTurnero;
    ultimoTurnoId: string | null;
    asignar: (viaje: ViajeHabilitado) => void;
    reprogramar: (turnoId: string, minutos?: number) => void;
    validar: (identificador: string) => void;
    configurarDia: (fecha: string, cambios: Partial<ConfiguracionDia>) => void;
};

export const TurneroContext = createContext<TurneroContexto | null>(null);
