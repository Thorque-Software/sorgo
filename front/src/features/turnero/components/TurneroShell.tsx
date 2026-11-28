import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Alert, Badge, SegmentedControl, Topbar } from "../../../design-system";
import { contenedor } from "../estilos";
import { TurneroProvider } from "../store/TurneroProvider";
import { useTurnero } from "../store/useTurnero";

const SECCIONES = [
    { value: "silo", label: "Silo / Portería" },
    { value: "pase", label: "Camionero" }
];

function seccionActual(pathname: string): string {
    const segmento = pathname.split("/")[2] ?? "silo";
    return SECCIONES.some((seccion) => seccion.value === segmento) ? segmento : "silo";
}

function rutaDe(seccion: string): string {
    return seccion === "silo" ? "/turnero" : `/turnero/${seccion}`;
}

function Layout() {
    const location = useLocation();
    const navigate = useNavigate();
    const { estado, feedback } = useTurnero();
    const seccion = seccionActual(location.pathname);

    return (
        <div style={{ background: "var(--surface-page)", color: "var(--text-body)", minHeight: "100vh" }}>
            <Topbar
                breadcrumb="Aleph Hackathon · Rosario"
                title="Turnero inteligente"
                actions={<Badge tone="success" dot>En vivo</Badge>}
                user={<Badge tone="brand" icon="truck">{estado.configuracion.nombre}</Badge>}
            />
            <div
                style={{
                    boxSizing: "border-box",
                    margin: "0 auto",
                    maxWidth: "var(--width-content)",
                    padding: "var(--space-4) var(--gutter-page-narrow) 0",
                    width: "100%"
                }}
            >
                <SegmentedControl
                    options={SECCIONES}
                    value={seccion}
                    onChange={(valor) => navigate(rutaDe(valor))}
                    aria-label="Perfiles del turnero"
                />
            </div>
            <main style={contenedor}>
                {feedback ? (
                    <Alert
                        tone={feedback.tono}
                        title={feedback.tono === "success" ? "Listo" : "No se pudo completar"}
                    >
                        {feedback.mensaje}
                    </Alert>
                ) : null}
                <Outlet />
            </main>
        </div>
    );
}

export function TurneroShell() {
    return (
        <TurneroProvider>
            <Layout />
        </TurneroProvider>
    );
}
