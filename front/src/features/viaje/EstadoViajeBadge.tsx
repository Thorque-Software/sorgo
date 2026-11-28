import { Badge } from "../../design-system";
import type { EstadoViaje } from "../../api/viajes";

type Tono = "neutral" | "brand" | "success" | "error";

const ETIQUETA: Record<EstadoViaje, { texto: string; tono: Tono }> = {
    en_curso: { texto: "En curso", tono: "brand" },
    planificado: { texto: "Próximo", tono: "neutral" },
    finalizado: { texto: "Terminado", tono: "success" },
    cancelado: { texto: "Cancelado", tono: "error" }
};

// Un solo mapa de estados para la tarjeta del camionero y la tabla del
// transporte: un viaje "en curso" no puede llamarse distinto según quién mire.
export function EstadoViajeBadge({ estado }: { estado: EstadoViaje }) {
    const { texto, tono } = ETIQUETA[estado];
    return (
        <Badge tone={tono} dot>
            {texto}
        </Badge>
    );
}
