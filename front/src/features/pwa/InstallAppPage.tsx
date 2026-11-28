import { Badge, Button, Card, Icon, Topbar } from "../../design-system";
import { AccountMenu } from "../../layout/AccountMenu";
import { PageBody } from "../../layout/PageBody";
import { isIos, isSafariDesktop } from "./platform";
import { useInstallPrompt } from "./useInstallPrompt";

const BENEFITS: Array<{ icon: string; text: string }> = [
    { icon: "layout-dashboard", text: "Abre a pantalla completa desde el ícono, sin la barra del navegador." },
    { icon: "circle-check", text: "Arranca aunque no tengas conexión: la pantalla de la app queda guardada en el dispositivo." },
    { icon: "download", text: "Se instala en el momento, sin pasar por una tienda de aplicaciones." }
];

// Instrucciones manuales para los navegadores que no ofrecen `beforeinstallprompt`
// (Safari de iOS y de escritorio). Cada variante es el camino real de ese navegador.
function manualSteps(): string[] {
    if (isIos()) {
        return [
            "Abrí esta pantalla en Safari.",
            "Tocá el botón Compartir de la barra inferior.",
            "Elegí «Agregar a pantalla de inicio» y confirmá con «Agregar»."
        ];
    }
    if (isSafariDesktop()) {
        return [
            "Con esta pantalla abierta, entrá al menú Archivo.",
            "Elegí «Agregar al Dock» y confirmá con «Agregar»."
        ];
    }
    return [
        "Abrí esta pantalla en Chrome o Edge, en el teléfono o en la computadora.",
        "Tocá el ícono de instalar de la barra de direcciones, o el menú del navegador.",
        "Confirmá con «Instalar»: el ícono queda en tu inicio o escritorio."
    ];
}

function BenefitList() {
    return (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {BENEFITS.map((benefit) => (
                <li key={benefit.icon} className="flex items-start gap-3">
                    <Icon name={benefit.icon} size={18} color="var(--ruta-600)" style={{ marginTop: 1 }} />
                    <span className="text-sm text-pretty">{benefit.text}</span>
                </li>
            ))}
        </ul>
    );
}

function InstallSteps() {
    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm text-text-muted text-pretty">
                Este navegador no ofrece el botón de instalación. Se puede instalar igual, en dos pasos:
            </p>
            <ol className="m-0 flex flex-col gap-2 pl-5 text-sm">
                {manualSteps().map((step) => (
                    <li key={step} className="text-pretty">
                        {step}
                    </li>
                ))}
            </ol>
        </div>
    );
}

// Pantalla dedicada a la instalación: explica qué gana la persona y ofrece el
// prompt nativo cuando el navegador lo permite. Es la versión extensa de lo que
// el aviso del feed ofrece en una línea.
export function InstallAppPage() {
    const { canInstall, isInstalled, install } = useInstallPrompt();

    return (
        <>
            <Topbar title="Instalar app" user={<AccountMenu />} />
            <PageBody>
                <Card
                    title="Sorgo en tu dispositivo"
                    subtitle="Instalada se abre como una app, no como una pestaña."
                    actions={isInstalled ? <Badge tone="success" dot>Instalada</Badge> : null}
                >
                    <div className="flex flex-col gap-5">
                        <BenefitList />
                        {isInstalled ? (
                            <p className="text-sm text-text-muted text-pretty">
                                Ya la estás usando desde el ícono de este dispositivo y no hace falta hacer nada más.
                            </p>
                        ) : canInstall ? (
                            <div>
                                <Button iconStart="download" onClick={install}>
                                    Instalar Sorgo
                                </Button>
                            </div>
                        ) : (
                            <InstallSteps />
                        )}
                    </div>
                </Card>
            </PageBody>
        </>
    );
}
