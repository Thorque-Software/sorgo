import { useState } from "react";
import { Button, Card, Icon, IconButton } from "../../design-system";
import { useInstallPrompt } from "./useInstallPrompt";

// Oferta de instalación en una línea, para arriba de una pantalla. Sólo aparece cuando el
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
            <div className="flex flex-wrap items-center gap-3">
                <Icon name="download" size={20} color="var(--ruta-600)" />
                <div className="min-w-0 flex-[1_1_220px]">
                    <p className="m-0 text-sm [font-weight:var(--weight-medium)]">
                        Instalá la app
                    </p>
                    <p className="m-0 text-xs text-text-muted">
                        La abrís desde el ícono, sin buscarla en el navegador.
                    </p>
                </div>
                <div className="flex flex-[1_0_auto] items-center justify-end gap-2">
                    <Button onClick={install}>Instalar</Button>
                    <IconButton icon="x" label="Descartar" size="lg" onClick={() => setDismissed(true)} />
                </div>
            </div>
        </Card>
    );
}
