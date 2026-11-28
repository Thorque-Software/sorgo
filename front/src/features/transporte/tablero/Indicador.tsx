import type { ReactNode } from "react";
import { Card, Icon } from "../../../design-system";

type IndicadorProps = {
    icono: string;
    titulo: string;
    valor: ReactNode;
    detalle: string;
};

// Un número y una línea que lo explica: el tablero se lee de un vistazo y
// cada cifra dice de qué es sin tener que adivinarlo.
export function Indicador({ icono, titulo, valor, detalle }: IndicadorProps) {
    return (
        <Card>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                <span style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", color: "var(--text-muted)", fontSize: "var(--text-sm)" }}>
                    <Icon name={icono} size={18} />
                    {titulo}
                </span>
                <span style={{ font: "var(--weight-bold) var(--text-4xl)/1 var(--font-display)", color: "var(--text-body)" }}>{valor}</span>
                <span style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>{detalle}</span>
            </div>
        </Card>
    );
}
