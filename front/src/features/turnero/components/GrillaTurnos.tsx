import { useNavigate } from "react-router-dom";
import { Badge, Button, Card, EmptyState, IconButton, Table } from "../../../design-system";
import { formatDate } from "../../../lib/format";
import { celda } from "../estilos";
import { grillaDelDia, resumenDelDia } from "../engine/turneroEngine";
import type { GrillaSlot, Turno } from "../engine/types";
import { useTurnero } from "../store/useTurnero";

export function GrillaTurnos({ fecha }: { fecha: string }) {
    const navigate = useNavigate();
    const { estado, reprogramar } = useTurnero();
    const grilla = grillaDelDia(estado, fecha);
    const resumen = resumenDelDia(estado, fecha);
    const darsenas = estado.configuracion.dias[fecha]?.darsenas ?? [];

    const validarPase = (qrToken: string) => navigate(`/silo?token=${qrToken}`);

    const celdaDarsena = (turno: Turno | undefined) => {
        if (!turno) return <Badge tone="neutral" dot>Libre</Badge>;

        return (
            <div style={celda}>
                <Badge tone={turno.estado === "INGRESADO" ? "success" : "brand"} dot>
                    {turno.estado === "INGRESADO" ? "Ingresado" : "Asignado"}
                </Badge>
                <strong style={{ fontFamily: "var(--font-mono)" }}>{turno.patente}</strong>
                <span style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>
                    {turno.chofer} · CTG {turno.cpe}
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
                    <Button
                        size="sm"
                        variant="secondary"
                        iconStart="cloud-rain"
                        disabled={turno.estado === "INGRESADO"}
                        onClick={() => reprogramar(turno.turnoId, 60)}
                    >
                        Simular atraso por lluvia (+60 min)
                    </Button>
                    <IconButton
                        icon="qr-code"
                        label={`Validar el pase de ${turno.patente}`}
                        size="sm"
                        onClick={() => validarPase(turno.qrToken)}
                    />
                </div>
            </div>
        );
    };

    return (
        <Card
            padded={false}
            title="Grilla de cupos en vivo"
            subtitle={`${formatDate(`${fecha}T12:00:00`)} · bloques de ${estado.configuracion.duracionMinutos} min`}
            actions={
                <Badge tone="brand" dot>
                    {resumen.cuposLibres} libres · {resumen.cuposOcupados} ocupados
                </Badge>
            }
        >
            {grilla.length === 0 ? (
                <EmptyState
                    icon="calendar"
                    title="Sin bloques para esta fecha"
                    description="Habilitá el día y configurá horarios y dársenas para ver la grilla."
                />
            ) : (
                <Table
                    dense
                    rows={grilla}
                    rowKey={(slot: GrillaSlot) => `${slot.fecha}-${slot.inicio}`}
                    columns={[
                        {
                            header: "Bloque",
                            mono: true,
                            width: 116,
                            cell: (slot: GrillaSlot) => (
                                <div style={celda}>
                                    <strong>{slot.inicio}</strong>
                                    <span style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>
                                        hasta {slot.fin}
                                    </span>
                                </div>
                            )
                        },
                        {
                            header: "Cupo",
                            cell: (slot: GrillaSlot) => (
                                <Badge
                                    tone={slot.libres === 0 ? "warning" : slot.ocupados === 0 ? "neutral" : "brand"}
                                    dot
                                >
                                    {slot.ocupados}/{slot.cupoMaximo}
                                </Badge>
                            )
                        },
                        ...darsenas.map((numero) => ({
                            header: `Dársena ${numero}`,
                            wrap: true,
                            cell: (slot: GrillaSlot) =>
                                celdaDarsena(slot.turnos.find((turno) => turno.darsena === numero))
                        }))
                    ]}
                />
            )}
        </Card>
    );
}
