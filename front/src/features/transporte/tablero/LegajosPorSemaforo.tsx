import type { SemaforoLegajo } from "../../../api/transporte";
import { SEMAFOROS, SemaforoLegajoBadge } from "../legajo/SemaforoLegajoBadge";

const ORDEN = Object.keys(SEMAFOROS) as SemaforoLegajo[];

export function LegajosPorSemaforo({ legajos }: { legajos: Partial<Record<SemaforoLegajo, number>> }) {
    return (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
            {ORDEN.map((semaforo) => (
                <li key={semaforo} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--space-3)" }}>
                    <SemaforoLegajoBadge semaforo={semaforo} />
                    <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: "var(--weight-semibold)" }}>{legajos[semaforo] ?? 0}</span>
                </li>
            ))}
        </ul>
    );
}
