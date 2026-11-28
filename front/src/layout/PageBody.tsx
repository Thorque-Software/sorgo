import type { ReactNode } from "react";
import "./AppLayout.css";

// Columna angosta y centrada que comparten las pantallas con sesión: pasar de
// una pantalla a otra no mueve el contenido de lugar.
export function PageBody({ children }: { children: ReactNode }) {
    return (
        <div className="page-body">
            <div className="page-body__column">{children}</div>
        </div>
    );
}
