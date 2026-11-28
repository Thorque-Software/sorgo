import type { Turno } from "../engine/types";

export function estadoTurno(turno: Turno): { texto: string; tono: "brand" | "success" } {
    return turno.estado === "INGRESADO" ? { texto: "Ya ingresó", tono: "success" } : { texto: "Por llegar", tono: "brand" };
}

export function ordenarPorHorario(turnos: Turno[]): Turno[] {
    return [...turnos].sort((uno, dos) => uno.slotInicio.localeCompare(dos.slotInicio) || uno.darsena - dos.darsena);
}
