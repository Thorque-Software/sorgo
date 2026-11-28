import { SUPUESTOS } from "./pitch";

// El viaje de ejemplo del pitch, no uno medido: el GPS dice que llega justo al turno y la tierra mojada suma el atraso.
export const KM_TOTAL = 146;
export const KM_ASFALTO = 131;
export const KM_TIERRA = KM_TOTAL - KM_ASFALTO;

const MINUTOS_POR_CUPO = 30;
export const MINUTO_TURNO = 16 * 60;
export const ATRASO_MIN = SUPUESTOS.atraso_tierra_mojada_min.valor;
export const MINUTO_LLEGADA_REAL = MINUTO_TURNO + ATRASO_MIN;
// El silo no inventa una hora: corre el turno al primer cupo de la grilla que queda después de la llegada real.
export const MINUTO_TURNO_CORRIDO = Math.ceil(MINUTO_LLEGADA_REAL / MINUTOS_POR_CUPO) * MINUTOS_POR_CUPO;

export function hora(minutoDelDia: number): string {
    const horas = Math.floor(minutoDelDia / 60);
    return `${String(horas).padStart(2, "0")}:${String(minutoDelDia % 60).padStart(2, "0")}`;
}
