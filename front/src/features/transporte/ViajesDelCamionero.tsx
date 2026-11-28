import { Card, EmptyState, Table } from "../../design-system";
import type { TableColumn } from "../../design-system";
import type { ViajeResumen } from "../../api/viajes";
import { formatDiaYHora } from "../../lib/format";
import { EstadoViajeBadge } from "../viaje/EstadoViajeBadge";

const SECCIONES: { titulo: string; incluye: (viaje: ViajeResumen) => boolean }[] = [
    { titulo: "En curso", incluye: (viaje) => viaje.estado === "en_curso" },
    { titulo: "Próximos", incluye: (viaje) => viaje.estado === "planificado" },
    { titulo: "Anteriores", incluye: (viaje) => viaje.estado === "finalizado" || viaje.estado === "cancelado" }
];

const COLUMNAS: TableColumn<ViajeResumen>[] = [
    { header: "Salida", cell: (viaje) => formatDiaYHora(viaje.salidaReal ?? viaje.salidaPrevista) },
    {
        header: "Ruta",
        wrap: true,
        cell: (viaje) => {
            const ultimo = viaje.destinos[viaje.destinos.length - 1];
            return (ultimo ? `${viaje.origen.nombre.replace("Acopio ", "")} a ${ultimo.nombre}` : viaje.origen.nombre.replace("Acopio ", ""));
        }
    },
    { header: "Estado", cell: (viaje) => <EstadoViajeBadge estado={viaje.estado} /> },
    { header: "CTG", cell: (viaje) => viaje.ctg ?? "—", mono: true, muted: true },
    { header: "Patente", cell: (viaje) => viaje.vehiculo.patenteTractor, mono: true, muted: true }
];

function Seccion({ titulo, viajes }: { titulo: string; viajes: ViajeResumen[] }) {
    if (viajes.length === 0) return null;

    return (
        <Card title={titulo} subtitle={`${viajes.length} ${viajes.length === 1 ? "viaje" : "viajes"}`} padded={false}>
            <Table dense columns={COLUMNAS} rows={viajes} rowKey={(viaje) => viaje.id} />
        </Card>
    );
}

// Todos los viajes del camionero, agrupados como en su propia lista: lo que
// está en la calle primero, el histórico al final.
export function ViajesDelCamionero({ viajes }: { viajes: ViajeResumen[] }) {
    if (viajes.length === 0) {
        return (
            <EmptyState
                icon="route"
                title="Sin viajes asignados"
                description="Cuando le asignes un viaje a este camionero, va a aparecer acá."
            />
        );
    }

    return (
        <>
            {SECCIONES.map(({ titulo, incluye }) => (
                <Seccion key={titulo} titulo={titulo} viajes={viajes.filter(incluye)} />
            ))}
        </>
    );
}
