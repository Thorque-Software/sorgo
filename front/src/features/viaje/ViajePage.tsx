import { Alert, Button, EmptyState, Skeleton } from "../../design-system";
import { avanzarViaje, getViajeActual } from "../../api/viajes";
import { urlTilesTransito } from "../../api/transito";
import { useAuth } from "../../auth/AuthContext";
import { useToast } from "../../notifications/ToastProvider";
import { useViajeActual } from "./useViajeActual";
import { useAvanzarViaje } from "./useAvanzarViaje";
import { ViajeDetalle } from "./ViajeDetalle";

function ViajeCargando() {
    return (
        <>
            <Skeleton height={168} radius="var(--radius-lg)" />
            <Skeleton height={56} />
            <Skeleton height={240} radius="var(--radius-md)" />
            <Skeleton height={220} radius="var(--radius-md)" />
        </>
    );
}

export function ViajePage() {
    const { user } = useAuth();
    const { showToast } = useToast();
    const { estado, recargar, refrescar } = useViajeActual(getViajeActual);
    const { ejecutar, enviando } = useAvanzarViaje({ avanzar: avanzarViaje, notificar: showToast, alTerminar: refrescar });

    if (estado.tipo === "cargando") return <ViajeCargando />;

    if (estado.tipo === "sin-viaje") {
        return (
            <EmptyState
                icon="route"
                title={estado.mensaje}
                description="Cuando tu transporte te asigne un viaje, lo vas a ver acá con los horarios de llegada."
                action={
                    <Button variant="secondary" onClick={recargar}>
                        Volver a fijarme
                    </Button>
                }
            />
        );
    }

    if (estado.tipo === "error") {
        return (
            <>
                <Alert tone="error" title="No pudimos cargar tu viaje">
                    {estado.mensaje}
                </Alert>
                <Button size="lg" fullWidth onClick={recargar}>
                    Probar de nuevo
                </Button>
            </>
        );
    }

    // La capa de tránsito sale de TomTom: sin esa fuente no hay imágenes que mostrar.
    const urlTransito = estado.viaje.ruta?.fuente === "tomtom" && user ? urlTilesTransito(user.token) : null;

    return (
        <ViajeDetalle
            viaje={estado.viaje}
            urlTransito={urlTransito}
            enviando={enviando}
            onAvanzar={ejecutar}
            onActualizar={recargar}
        />
    );
}
