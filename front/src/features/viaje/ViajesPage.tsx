import { Alert, Button, EmptyState, Skeleton } from "../../design-system";
import { getViajes } from "../../api/viajes";
import type { ViajeResumen } from "../../api/viajes";
import { useRecurso } from "../../lib/useRecurso";
import { ViajeCard } from "./ViajeCard";

const SECCIONES: { titulo: string; incluye: (viaje: ViajeResumen) => boolean }[] = [
    { titulo: "En curso", incluye: (v) => v.estado === "en_curso" },
    { titulo: "Próximos", incluye: (v) => v.estado === "planificado" },
    { titulo: "Anteriores", incluye: (v) => v.estado === "finalizado" || v.estado === "cancelado" }
];

function Seccion({ titulo, viajes }: { titulo: string; viajes: ViajeResumen[] }) {
    if (viajes.length === 0) return null;
    return (
        <section style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
            <h2 style={{ font: "var(--weight-bold) var(--text-xl) var(--font-display)" }}>{titulo}</h2>
            {viajes.map((viaje) => (
                <ViajeCard key={viaje.id} viaje={viaje} />
            ))}
        </section>
    );
}

export function ViajesPage() {
    const { estado, recargar } = useRecurso(getViajes);

    if (estado.tipo === "cargando") {
        return (
            <>
                <Skeleton height={28} width={160} />
                <Skeleton height={150} radius="var(--radius-md)" />
                <Skeleton height={150} radius="var(--radius-md)" />
            </>
        );
    }

    if (estado.tipo === "error" || estado.tipo === "no-encontrado") {
        return (
            <>
                <Alert tone="error" title="No pudimos cargar tus viajes">
                    {estado.mensaje}
                </Alert>
                <Button size="lg" fullWidth onClick={recargar}>
                    Probar de nuevo
                </Button>
            </>
        );
    }

    if (estado.dato.length === 0) {
        return (
            <EmptyState
                icon="route"
                title="No tenés viajes asignados"
                description="Cuando tu transporte te asigne un viaje, lo vas a ver acá."
                action={
                    <Button variant="secondary" onClick={recargar}>
                        Actualizar la lista
                    </Button>
                }
            />
        );
    }

    return (
        <>
            <h1 style={{ font: "var(--weight-bold) var(--text-3xl)/var(--leading-tight) var(--font-display)" }}>Mis viajes</h1>
            {SECCIONES.map(({ titulo, incluye }) => (
                <Seccion key={titulo} titulo={titulo} viajes={estado.dato.filter(incluye)} />
            ))}
        </>
    );
}
