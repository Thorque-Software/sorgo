import { useNavigate } from "react-router-dom";
import { Badge, Card, EmptyState, IconButton, Table } from "../../../design-system";
import { formatDate } from "../../../lib/format";
import { celda } from "../estilos";
import { turnosDelDia } from "../engine/turneroEngine";
import type { Turno } from "../engine/types";
import { useTurnero } from "../store/useTurnero";

export function TurnosDelDia({ fecha }: { fecha: string }) {
    const navigate = useNavigate();
    const { estado } = useTurnero();
    const turnos = turnosDelDia(estado, fecha).sort(
        (uno, dos) =>
            uno.slotInicio.localeCompare(dos.slotInicio) || uno.darsena - dos.darsena
    );

    return (
        <Card
            padded={false}
            title="Turnos asignados del día"
            subtitle={formatDate(`${fecha}T12:00:00`)}
            actions={
                <Badge tone="brand" icon="truck">
                    {turnos.length} {turnos.length === 1 ? "turno" : "turnos"}
                </Badge>
            }
        >
            {turnos.length === 0 ? (
                <EmptyState
                    icon="calendar"
                    title="No hay turnos asignados"
                    description="Cuando se asigne una CPE con OCR habilitado, aparece en esta lista."
                />
            ) : (
                <Table
                    dense
                    rows={turnos}
                    rowKey={(turno: Turno) => turno.turnoId}
                    columns={[
                        { header: "Turno", mono: true, cell: (turno: Turno) => turno.turnoId },
                        {
                            header: "Camión",
                            wrap: true,
                            cell: (turno: Turno) => (
                                <div style={celda}>
                                    <strong style={{ fontFamily: "var(--font-mono)" }}>{turno.patente}</strong>
                                    <span style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>
                                        {turno.chofer}
                                    </span>
                                </div>
                            )
                        },
                        { header: "CTG", mono: true, cell: (turno: Turno) => turno.cpe },
                        {
                            header: "Bloque",
                            mono: true,
                            cell: (turno: Turno) => `${turno.slotInicio} - ${turno.slotFin}`
                        },
                        { header: "Dársena", align: "right", cell: (turno: Turno) => turno.darsena },
                        {
                            header: "Estado",
                            cell: (turno: Turno) => (
                                <Badge tone={turno.estado === "INGRESADO" ? "success" : "brand"} dot>
                                    {turno.estado === "INGRESADO" ? "Ingresado" : "Asignado"}
                                </Badge>
                            )
                        },
                        {
                            header: "Pase",
                            align: "right",
                            cell: (turno: Turno) => (
                                <IconButton
                                    icon="qr-code"
                                    label={`Ver pase QR de ${turno.patente}`}
                                    size="sm"
                                    onClick={() => navigate(`/turnero/pase?turnoId=${turno.turnoId}`)}
                                />
                            )
                        }
                    ]}
                />
            )}
        </Card>
    );
}
