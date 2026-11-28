import { Badge } from "../../../design-system";
import type { SemaforoLegajo } from "../../../api/transporte";

type Tono = "success" | "warning" | "error" | "accent" | "neutral";

// Los colores de estado van siempre con ícono y palabra: un camionero con el
// legajo vencido no puede depender de que alguien distinga rojo de verde.
const ESTADOS: { clave: SemaforoLegajo; texto: string; tono: Tono; icono: string }[] = [
    { clave: "verde", texto: "En regla", tono: "success", icono: "circle-check" },
    { clave: "amarillo", texto: "Con observaciones", tono: "warning", icono: "triangle-alert" },
    { clave: "rojo", texto: "Rechazado o vencido", tono: "error", icono: "file-x" },
    { clave: "en_revision", texto: "En revisión", tono: "accent", icono: "file-clock" },
    { clave: "sin_legajo", texto: "Falta cargar", tono: "neutral", icono: "upload" }
];

export function LegajosPorSemaforo({ legajos }: { legajos: Partial<Record<SemaforoLegajo, number>> }) {
    return (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
            {ESTADOS.map(({ clave, texto, tono, icono }) => (
                <li key={clave} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--space-3)" }}>
                    <Badge tone={tono} icon={icono}>
                        {texto}
                    </Badge>
                    <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: "var(--weight-semibold)" }}>{legajos[clave] ?? 0}</span>
                </li>
            ))}
        </ul>
    );
}
