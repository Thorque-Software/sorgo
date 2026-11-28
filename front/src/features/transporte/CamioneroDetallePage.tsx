import { useCallback, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Button, Card, EmptyState, Skeleton, Topbar } from "../../design-system";
import type { ChoferDetalle } from "../../api/choferes";
import { getChofer } from "../../api/choferes";
import { Dato } from "../../components/Dato";
import { useRecurso } from "../../lib/useRecurso";
import { PageBody } from "../../layout/PageBody";
import { EstadoDelCamionero } from "./EstadoDelCamionero";
import { LegajoDelCamionero } from "./legajo/LegajoDelCamionero";
import { ViajesDelCamionero } from "./ViajesDelCamionero";

function Datos({ chofer }: { chofer: ChoferDetalle }) {
    const datos = [
        { etiqueta: "DNI", valor: chofer.dni, mono: true },
        { etiqueta: "CUIT", valor: chofer.cuit, mono: true },
        { etiqueta: "Email", valor: chofer.email }
    ];

    return (
        <Card title="Datos del camionero" actions={<EstadoDelCamionero estado={chofer.estado} />}>
            <dl
                style={{
                    margin: 0,
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
                    gap: "var(--space-4)"
                }}
            >
                {datos.map((dato) => (
                    <Dato key={dato.etiqueta} {...dato} />
                ))}
            </dl>
        </Card>
    );
}

function Contenido({ id, onBack }: { id: number; onBack: () => void }) {
    const pedirChofer = useCallback(() => getChofer(id), [id]);
    const { estado, recargar } = useRecurso(pedirChofer);
    const titulo = estado.tipo === "listo" ? `${estado.dato.nombre} ${estado.dato.apellido}` : "Camionero";

    return (
        <>
            <Topbar title={titulo} onBack={onBack} backLabel="Volver a camioneros" />
            <PageBody>
                {estado.tipo === "cargando" ? (
                    <>
                        <Skeleton height={148} radius="var(--radius-md)" />
                        <Skeleton height={200} radius="var(--radius-md)" />
                    </>
                ) : null}

                {estado.tipo === "no-encontrado" ? (
                    <EmptyState
                        icon="users"
                        title={estado.mensaje}
                        description="Volvé a la lista para elegir uno de los camioneros de tu empresa."
                    />
                ) : null}

                {estado.tipo === "error" ? (
                    <>
                        <Alert tone="error" title="No pudimos cargar el camionero">
                            {estado.mensaje}
                        </Alert>
                        <Button size="lg" fullWidth onClick={recargar}>
                            Probar de nuevo
                        </Button>
                    </>
                ) : null}

                {estado.tipo === "listo" ? (
                    <>
                        <Datos chofer={estado.dato} />
                        <LegajoDelCamionero chofer={estado.dato} />
                        <ViajesDelCamionero viajes={estado.dato.viajes} />
                    </>
                ) : null}
            </PageBody>
        </>
    );
}

export function CamioneroDetallePage() {
    const id = Number(useParams().id);
    const navigate = useNavigate();
    const volver = () => navigate("/transporte/camioneros");

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    if (!Number.isInteger(id) || id <= 0) {
        return (
            <>
                <Topbar title="Camionero" onBack={volver} backLabel="Volver a camioneros" />
                <PageBody>
                    <EmptyState
                        icon="users"
                        title="Ese camionero no existe"
                        description="Volvé a la lista para elegir uno de los camioneros de tu empresa."
                    />
                </PageBody>
            </>
        );
    }

    // `key` reinicia el estado al pasar de un camionero a otro.
    return <Contenido key={id} id={id} onBack={volver} />;
}
