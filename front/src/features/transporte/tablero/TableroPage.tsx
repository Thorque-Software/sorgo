import { useNavigate } from "react-router-dom";
import { Alert, Button, Card, Skeleton, Table, Topbar } from "../../../design-system";
import type { TableColumn } from "../../../design-system";
import { getResumenTransporte } from "../../../api/transporte";
import type { ResumenTransporte } from "../../../api/transporte";
import { useRecurso } from "../../../lib/useRecurso";
import { formatDiaYHora, formatFranjaTurno } from "../../../lib/format";
import { PageBody } from "../../../layout/PageBody";
import { EstadoViajeBadge } from "../../viaje/EstadoViajeBadge";
import { Indicador } from "./Indicador";
import { BarrasPorCantidad } from "./BarrasPorCantidad";
import { LegajosPorSemaforo } from "./LegajosPorSemaforo";

type Proximo = ResumenTransporte["proximos"][number];

const COLUMNAS: TableColumn<Proximo>[] = [
    { header: "Salida", cell: (v) => formatDiaYHora(v.salidaReal ?? v.salidaPrevista) },
    { header: "Camionero", cell: (v) => v.chofer, wrap: true },
    { header: "Recorrido", cell: (v) => `${v.origen.nombre.replace("Acopio ", "")} → ${v.destinos[v.destinos.length - 1]?.nombre ?? "—"}`, wrap: true },
    { header: "Estado", cell: (v) => <EstadoViajeBadge estado={v.estado} /> },
    {
        header: "Turno",
        cell: (v) => {
            const turno = v.destinos.find((d) => d.turno && d.estado !== "completado")?.turno;
            return turno ? `${formatFranjaTurno(turno)} · D${turno.darsena}` : "—";
        },
        muted: true
    }
];

function Tablero({ resumen }: { resumen: ResumenTransporte }) {
    const navigate = useNavigate();
    const { camioneros, viajes, turnosHoy, legajos } = resumen;
    const enRegla = legajos.verde ?? 0;

    return (
        <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "var(--space-3)" }}>
                <Indicador icono="truck" titulo="En viaje" valor={camioneros.en_viaje ?? 0} detalle={`de ${camioneros.total} camioneros`} />
                <Indicador icono="calendar" titulo="Salidas hoy" valor={viajes.salidasHoy} detalle={`${viajes.planificado ?? 0} viajes próximos en total`} />
                <Indicador
                    icono="qr-code"
                    titulo="Turnos hoy"
                    valor={(turnosHoy.ASIGNADO ?? 0) + (turnosHoy.INGRESADO ?? 0)}
                    detalle={`${turnosHoy.INGRESADO ?? 0} ya ingresaron al silo`}
                />
                <Indicador icono="shield-check" titulo="Legajos en regla" valor={`${enRegla}/${camioneros.total}`} detalle="según el último OCR de cada camionero" />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "var(--space-3)" }}>
                <Card title="Viajes por estado" subtitle="Todos los viajes de la empresa">
                    <BarrasPorCantidad
                        titulo="Viajes por estado"
                        filas={[
                            { etiqueta: "En curso", cantidad: viajes.en_curso ?? 0 },
                            { etiqueta: "Próximos", cantidad: viajes.planificado ?? 0 },
                            { etiqueta: "Terminados", cantidad: viajes.finalizado ?? 0 },
                            { etiqueta: "Cancelados", cantidad: viajes.cancelado ?? 0 }
                        ]}
                    />
                </Card>
                <Card
                    title="Legajos de camioneros"
                    subtitle="Validación documental con OCR"
                    actions={
                        <Button size="sm" variant="ghost" onClick={() => navigate("/transporte/camioneros")}>
                            Ver camioneros
                        </Button>
                    }
                >
                    <LegajosPorSemaforo legajos={legajos} />
                </Card>
            </div>

            <Card
                title="Próximos viajes"
                subtitle="En curso y por salir"
                padded={false}
                actions={
                    <Button size="sm" iconStart="plus" onClick={() => navigate("/transporte/viajes/nuevo")}>
                        Cargar viaje
                    </Button>
                }
            >
                <Table columns={COLUMNAS} rows={resumen.proximos} rowKey={(v) => v.id} empty="No hay viajes en curso ni por salir." />
            </Card>
        </>
    );
}

export function TableroPage() {
    const { estado, recargar } = useRecurso(getResumenTransporte);

    return (
        <>
            <Topbar title="Resumen" breadcrumb="Transporte" />
            <PageBody>
                {estado.tipo === "cargando" ? <Skeleton height={320} radius="var(--radius-md)" /> : null}
                {estado.tipo === "error" || estado.tipo === "no-encontrado" ? (
                    <>
                        <Alert tone="error" title="No pudimos cargar el resumen">
                            {estado.mensaje}
                        </Alert>
                        <Button onClick={recargar}>Probar de nuevo</Button>
                    </>
                ) : null}
                {estado.tipo === "listo" ? <Tablero resumen={estado.dato} /> : null}
            </PageBody>
        </>
    );
}
