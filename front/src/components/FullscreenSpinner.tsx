import { Icon } from "../design-system";

export function FullscreenSpinner() {
    return (
        <div role="status" aria-label="Cargando" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
            <Icon name="loader-circle" size={32} color="var(--ruta-600)" style={{ animation: "sorgo-spin 900ms linear infinite" }} />
        </div>
    );
}
