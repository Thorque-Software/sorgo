import { Alert, Button, EmptyState, Skeleton } from "../../design-system";
import { getViajeActual } from "../../api/viajes";
import { useViajeActual } from "./useViajeActual";
import { ViajeDetalle } from "./ViajeDetalle";

function ViajeCargando() {
    return (
        <>
            <Skeleton height={168} radius="var(--radius-lg)" />
            <Skeleton height={56} />
            <Skeleton height={260} radius="var(--radius-md)" />
            <Skeleton height={180} radius="var(--radius-md)" />
        </>
    );
}

export function ViajePage() {
    const { estado, recargar } = useViajeActual(getViajeActual);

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

    return <ViajeDetalle viaje={estado.viaje} onActualizar={recargar} />;
}
