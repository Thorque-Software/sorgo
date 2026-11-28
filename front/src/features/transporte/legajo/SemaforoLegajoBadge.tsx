import { Badge } from "../../../design-system";
import type { SemaforoLegajo } from "../../../api/transporte";

type Tono = "success" | "warning" | "error" | "accent" | "neutral";

// Un solo mapa de semáforos para el tablero, la lista y la ficha: un legajo
// "en regla" no puede llamarse distinto según la pantalla. Color siempre con
// ícono y palabra.
export const SEMAFOROS: Record<SemaforoLegajo, { texto: string; tono: Tono; icono: string }> = {
    verde: { texto: "En regla", tono: "success", icono: "circle-check" },
    amarillo: { texto: "Con observaciones", tono: "warning", icono: "triangle-alert" },
    rojo: { texto: "Rechazado o vencido", tono: "error", icono: "file-x" },
    en_revision: { texto: "En revisión", tono: "accent", icono: "file-clock" },
    sin_legajo: { texto: "Falta cargar", tono: "neutral", icono: "upload" }
};

export function SemaforoLegajoBadge({ semaforo }: { semaforo: SemaforoLegajo }) {
    const { texto, tono, icono } = SEMAFOROS[semaforo];
    return (
        <Badge tone={tono} icon={icono}>
            {texto}
        </Badge>
    );
}
