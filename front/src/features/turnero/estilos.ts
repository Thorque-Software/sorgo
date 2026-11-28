import type { CSSProperties } from "react";

export const contenedor: CSSProperties = {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "var(--space-4)",
    margin: "0 auto",
    maxWidth: "var(--width-content)",
    padding: "var(--space-5) var(--gutter-page-narrow)",
    width: "100%"
};

export const columna: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "var(--space-4)"
};

export const grillaFormulario: CSSProperties = {
    display: "grid",
    gap: "var(--space-3)",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))"
};

export const celda: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "var(--space-1)"
};

export const fila: CSSProperties = {
    alignItems: "center",
    display: "flex",
    flexWrap: "wrap",
    gap: "var(--space-2)"
};
