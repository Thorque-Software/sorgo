import { EmptyState, Topbar } from "../../design-system";

export function TransporteHome() {
    return (
        <>
            <Topbar title="Viajes" />
            <div style={{ padding: "var(--space-6) var(--gutter-page)" }}>
                <EmptyState
                    icon="truck"
                    title="Panel del transporte en construcción"
                    description="Acá vas a cargar choferes, vehículos y viajes, y revisar su documentación."
                />
            </div>
        </>
    );
}
