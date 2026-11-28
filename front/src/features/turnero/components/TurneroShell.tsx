import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { Badge, Topbar } from "../../../design-system";
import { useToast } from "../../../notifications/ToastProvider";
import { contenedor } from "../estilos";
import { TurneroProvider } from "../store/TurneroProvider";
import { useTurnero } from "../store/useTurnero";
import "./turnero.css";

function Layout() {
    const { estado, feedback } = useTurnero();
    const { showToast } = useToast();

    // El aviso sale por el toast de la app: la acción puede estar a una pantalla del encabezado y el toast ya esquiva la barra del teléfono.
    useEffect(() => {
        if (feedback) showToast(feedback.tono, feedback.mensaje);
    }, [feedback, showToast]);

    return (
        <>
            <Topbar
                title="Turnos de descarga"
                user={
                    <span className="turnero-solo-escritorio">
                        <Badge tone="brand" icon="warehouse">
                            {estado.configuracion.nombre}
                        </Badge>
                    </span>
                }
            />
            <main style={contenedor}>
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
