import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert, Button, Card, EmptyState, Skeleton, Table, Topbar } from "../../design-system";
import type { TableColumn } from "../../design-system";
import type { ChoferResumen, ConteoDeViajes } from "../../api/choferes";
import { getChoferes } from "../../api/choferes";
import { useRecurso } from "../../lib/useRecurso";
import { PageBody } from "../../layout/PageBody";
import { EstadoDelCamionero } from "./EstadoDelCamionero";
import { SemaforoLegajoBadge } from "./legajo/SemaforoLegajoBadge";
import { NuevoCamioneroDialog } from "./NuevoCamioneroDialog";

function totalDeViajes({ total }: ConteoDeViajes) {
    if (total === 0) return "Sin viajes";
    return `${total} ${total === 1 ? "viaje" : "viajes"}`;
}

function movimiento({ enCurso, planificados }: ConteoDeViajes) {
    const partes = [];
    if (enCurso > 0) partes.push(`${enCurso} en curso`);
    if (planificados > 0) partes.push(`${planificados} ${planificados === 1 ? "próximo" : "próximos"}`);
    return partes.join(" · ");
}

const COLUMNAS: TableColumn<ChoferResumen>[] = [
    {
        header: "Camionero",
        wrap: true,
        cell: (chofer) => (
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <Link
                    to={`/transporte/camioneros/${chofer.id}`}
                    // La fila entera navega; el link no tiene que disparar las dos.
                    onClick={(event) => event.stopPropagation()}
                    style={{ color: "var(--ruta-700)", fontWeight: "var(--weight-semibold)", textDecoration: "none" }}
                >
                    {chofer.apellido}, {chofer.nombre}
                </Link>
                <span style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>{chofer.email}</span>
            </div>
        )
    },
    { header: "Estado", cell: (chofer) => <EstadoDelCamionero estado={chofer.estado} /> },
    { header: "Legajo", cell: (chofer) => <SemaforoLegajoBadge semaforo={chofer.legajo} /> },
    {
        header: "Viajes",
        wrap: true,
        cell: (chofer) => {
            const resumen = movimiento(chofer.conteo);
            return (
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <span>{totalDeViajes(chofer.conteo)}</span>
                    {resumen ? <span style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>{resumen}</span> : null}
                </div>
            );
        }
    },
    { header: "DNI", cell: (chofer) => chofer.dni, mono: true, muted: true }
];

function Lista({ choferes, onNuevo }: { choferes: ChoferResumen[]; onNuevo: () => void }) {
    const navigate = useNavigate();

    if (choferes.length === 0) {
        return (
            <EmptyState
                icon="users"
                title="Todavía no cargaste camioneros"
                description="Sumá a los que manejan para asignarles viajes y seguir su estado."
                action={
                    <Button iconStart="plus" onClick={onNuevo}>
                        Nuevo camionero
                    </Button>
                }
            />
        );
    }

    return (
        <Card padded={false}>
            <Table
                columns={COLUMNAS}
                rows={choferes}
                rowKey={(chofer) => chofer.id}
                onRowClick={(chofer) => navigate(`/transporte/camioneros/${chofer.id}`)}
            />
        </Card>
    );
}

export function CamionerosPage() {
    const { estado, recargar } = useRecurso(getChoferes);
    const [creando, setCreando] = useState(false);

    const cerrarAlta = () => setCreando(false);

    return (
        <>
            <Topbar
                title="Camioneros"
                actions={
                    <Button iconStart="plus" onClick={() => setCreando(true)}>
                        Nuevo camionero
                    </Button>
                }
            />
            <PageBody>
                {estado.tipo === "cargando" ? (
                    <>
                        <Skeleton height={28} width={160} />
                        <Skeleton height={220} radius="var(--radius-md)" />
                    </>
                ) : null}

                {estado.tipo === "error" || estado.tipo === "no-encontrado" ? (
                    <>
                        <Alert tone="error" title="No pudimos cargar los camioneros">
                            {estado.mensaje}
                        </Alert>
                        <Button size="lg" fullWidth onClick={recargar}>
                            Probar de nuevo
                        </Button>
                    </>
                ) : null}

                {estado.tipo === "listo" ? (
                    <Lista choferes={estado.dato} onNuevo={() => setCreando(true)} />
                ) : null}
            </PageBody>

            {creando ? (
                <NuevoCamioneroDialog
                    onClose={cerrarAlta}
                    onCreado={() => {
                        cerrarAlta();
                        recargar();
                    }}
                />
            ) : null}
        </>
    );
}
