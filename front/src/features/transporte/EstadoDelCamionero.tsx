import { Badge } from "../../design-system";
import type { EstadoChofer } from "../../api/choferes";

type Tono = "brand" | "success" | "neutral";

const ETIQUETA: Record<EstadoChofer, { texto: string; tono: Tono }> = {
    en_viaje: { texto: "En viaje", tono: "brand" },
    disponible: { texto: "Disponible", tono: "success" },
    sin_viajes: { texto: "Sin viajes", tono: "neutral" }
};

// El mismo badge en la lista y en el detalle: el estado se lee igual en toda
// la sección.
export function EstadoDelCamionero({ estado }: { estado: EstadoChofer }) {
    const { texto, tono } = ETIQUETA[estado];
    return (
        <Badge tone={tono} dot>
            {texto}
        </Badge>
    );
}
