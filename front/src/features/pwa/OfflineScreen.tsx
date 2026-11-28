import { Button, Card, EmptyState } from "../../design-system";
import { useInstallPrompt } from "./useInstallPrompt";

// Pantalla completa: sin conexión no hay datos que mostrar, así que se explica
// qué pasa y se ofrece reintentar sin sacar a la persona de la app. No lleva
// Topbar ni Sidebar a propósito — no hay nada navegable mientras dure el corte.
export function OfflineScreen() {
    const { canInstall, install } = useInstallPrompt();

    return (
        <div
            style={{
                minHeight: "100dvh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "var(--gutter-page)",
                background: "var(--surface-page)"
            }}
        >
            <div style={{ width: "100%", maxWidth: 480 }}>
                <Card>
                    <EmptyState
                        icon="circle-alert"
                        title="Sin conexión"
                        description="Dejá la app abierta y se actualiza sola cuando vuelva la conexión."
                        action={<Button onClick={() => window.location.reload()}>Probar de nuevo</Button>}
                    />
                </Card>

                {canInstall ? (
                    <div
                        style={{
                            marginTop: "var(--space-4)",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            gap: "var(--space-2)"
                        }}
                    >
                        <Button variant="secondary" iconStart="download" onClick={install}>
                            Instalar la app
                        </Button>
                        <p
                            style={{
                                margin: 0,
                                maxWidth: "42ch",
                                textAlign: "center",
                                fontSize: "var(--text-xs)",
                                color: "var(--text-muted)",
                                textWrap: "pretty"
                            }}
                        >
                            Instalala y la próxima vez la abrís desde el ícono.
                        </p>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
