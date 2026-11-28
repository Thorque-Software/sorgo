import { createContext } from "react";
import type { IngresoValidado } from "../../../api/turnero";
import type { ConfiguracionDia, EstadoTurnero, ViajeHabilitado } from "../engine/types";

export type FeedbackTurnero = { tono: "success" | "error"; mensaje: string } | null;

export type TurneroContexto = {
    estado: EstadoTurnero;
    feedback: FeedbackTurnero;
    ultimoTurnoId: string | null;
    asignar: (viaje: ViajeHabilitado) => void;
    reprogramar: (turnoId: string, minutos?: number) => void;
    // Devuelve el detalle del ingreso (viaje, hueco, llegada) o null si falló.
    validar: (identificador: string) => Promise<IngresoValidado | null>;
    configurarDia: (fecha: string, cambios: Partial<ConfiguracionDia>) => void;
};

export const TurneroContext = createContext<TurneroContexto | null>(null);
