import { Outlet } from "react-router-dom";
import { Alert, Badge, Topbar } from "../../../design-system";
import { contenedor } from "../estilos";
import { TurneroProvider } from "../store/TurneroProvider";
import { useTurnero } from "../store/useTurnero";

function Layout() {
    const { estado, feedback } = useTurnero();

    return (
        <>
            <Topbar
                breadcrumb="Portería"
                title="Turnero"
                actions={<Badge tone="success" dot>En vivo</Badge>}
                user={<Badge tone="brand" icon="truck">{estado.configuracion.nombre}</Badge>}
            />
            <main style={contenedor}>
                {feedback ? (
                    <Alert tone={feedback.tono} title={feedback.tono === "success" ? "Listo" : "No se pudo completar"}>
                        {feedback.mensaje}
                    </Alert>
                ) : null}
                <Outlet />
            </main>
        </>
    );
}

// La vista de la portería del silo. El pase del camionero ya no vive acá:
// lo ve en su propio viaje, con el turno que le asignó el back.
export function TurneroShell() {
    return (
        <TurneroProvider>
            <Layout />
        </TurneroProvider>
    );
}
