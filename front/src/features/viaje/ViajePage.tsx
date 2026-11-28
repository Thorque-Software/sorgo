import { useCallback, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Button, EmptyState, Skeleton } from "../../design-system";
import { avanzarViaje, getViaje } from "../../api/viajes";
import { urlTilesTransito } from "../../api/transito";
import { useAuth } from "../../auth/AuthContext";
import { useToast } from "../../notifications/ToastProvider";
import { useRecurso } from "../../lib/useRecurso";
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

function VolverALaLista() {
    const navigate = useNavigate();
    return (
        <Button variant="ghost" iconStart="chevron-left" onClick={() => navigate("/viaje")} style={{ alignSelf: "flex-start" }}>
            Mis viajes
        </Button>
    );
}

function ContenidoDelViaje({ id }: { id: number }) {
    const { user } = useAuth();
    const { showToast } = useToast();
    const pedirViaje = useCallback(() => getViaje(id), [id]);
    const avanzar = useCallback((paso: string) => avanzarViaje(id, paso), [id]);
    const { estado, recargar, refrescar } = useRecurso(pedirViaje);
    const { ejecutar, enviando } = useAvanzarViaje({ avanzar, notificar: showToast, alTerminar: refrescar });

    if (estado.tipo === "cargando") return <ViajeCargando />;

    if (estado.tipo === "no-encontrado") {
        return <EmptyState icon="route" title={estado.mensaje} description="Volvé a la lista para elegir uno de tus viajes." />;
    }

    if (estado.tipo === "error") {
        return (
            <>
                <Alert tone="error" title="No pudimos cargar el viaje">
                    {estado.mensaje}
                </Alert>
                <Button size="lg" fullWidth onClick={recargar}>
                    Probar de nuevo
                </Button>
            </>
        );
    }

    // La capa de tránsito sale de TomTom: sin esa fuente no hay imágenes que mostrar.
    const urlTransito = estado.dato.ruta?.fuente === "tomtom" && user ? urlTilesTransito(user.token) : null;

    return (
        <ViajeDetalle viaje={estado.dato} urlTransito={urlTransito} enviando={enviando} onAvanzar={ejecutar} onActualizar={recargar} />
    );
}

export function ViajePage() {
    const id = Number(useParams().id);

    // Sin esto el detalle abre a la altura donde quedó la lista, y lo
    // primero que tiene que ver el camionero es el cartel de arriba.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    return (
        <>
            <VolverALaLista />
            {/* `key` reinicia el estado al pasar de un viaje a otro. */}
            {Number.isInteger(id) && id > 0 ? (
                <ContenidoDelViaje key={id} id={id} />
            ) : (
                <EmptyState icon="route" title="Ese viaje no existe" description="Volvé a la lista para elegir uno de tus viajes." />
            )}
        </>
    );
}
