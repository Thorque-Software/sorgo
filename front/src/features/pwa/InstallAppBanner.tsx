import { useState } from "react";
import { Button, Card, Icon, IconButton } from "../../design-system";
import { useInstallPrompt } from "./useInstallPrompt";

// Oferta de instalación en una línea, arriba del feed. Sólo aparece cuando el
// navegador ya avisó que la app se puede instalar (Chromium de escritorio y
// Android): donde no hay prompt nativo no se muestra, para no ofrecer algo que
// después requiere instrucciones a mano.
export function InstallAppBanner() {
    const { canInstall, install } = useInstallPrompt();
    const [dismissed, setDismissed] = useState(false);

    if (!canInstall || dismissed) return null;

    return (
        <Card>
            {/* Con flex-wrap los botones bajan a su propia fila cuando el texto no
                entra al lado (teléfono), sin un breakpoint propio. */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--space-3)" }}>
                <Icon name="download" size={20} color="var(--ruta-600)" />
                <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: "var(--text-sm)", fontWeight: "var(--weight-medium)" }}>
                        Instalá Sorgo en este dispositivo
                    </p>
                    <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>
                        Abre desde el ícono y arranca aunque no tengas conexión.
                    </p>
                </div>
                <div
                    style={{
                        display: "flex",
                        flex: "1 0 auto",
                        justifyContent: "flex-end",
                        alignItems: "center",
                        gap: "var(--space-2)"
                    }}
                >
                    <Button onClick={install}>Instalar</Button>
                    <IconButton icon="x" label="Descartar" size="lg" onClick={() => setDismissed(true)} />
                </div>
            </div>
        </Card>
    );
}
