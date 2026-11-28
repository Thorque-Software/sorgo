import type { CSSProperties } from "react";

// Más ancho que --width-content: la portería se usa en escritorio con calendario y formulario lado a lado.
export const contenedor: CSSProperties = {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "var(--space-4)",
    margin: "0 auto",
    maxWidth: "1440px",
    padding: "var(--space-5) var(--gutter-page) var(--space-10)",
    width: "100%"
};

export const columna: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "var(--space-4)"
};

export const grillaFormulario: CSSProperties = {
    display: "grid",
    gap: "var(--space-4)",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))"
};
