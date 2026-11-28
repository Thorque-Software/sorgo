import { EmptyState, Topbar } from "../../design-system";

export function SiloHome() {
    return (
        <>
            <Topbar title="Turnos" />
            <div style={{ padding: "var(--space-6) var(--gutter-page)" }}>
                <EmptyState
                    icon="building-2"
                    title="Turnero del silo en construcción"
                    description="Acá vas a ver los camiones que llegan, sus turnos y el ingreso con QR."
                />
            </div>
        </>
    );
}
