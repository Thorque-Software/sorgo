import { useNavigate } from "react-router-dom";
import { Badge, Button, Card, EmptyState, IconButton, Table } from "../../../design-system";
import { turnosDelDia } from "../engine/turneroEngine";
import type { Turno } from "../engine/types";
import { useTurnero } from "../store/useTurnero";
import { estadoTurno, ordenarPorHorario } from "./estadoTurno";

function EstadoBadge({ turno }: { turno: Turno }) {
    const estado = estadoTurno(turno);
    return (
        <Badge tone={estado.tono} dot>
            {estado.texto}
        </Badge>
    );
}

export function TurnosDelDia({ fecha }: { fecha: string }) {
    const navigate = useNavigate();
    const { estado } = useTurnero();
    const turnos = ordenarPorHorario(turnosDelDia(estado, fecha));
    const darIngreso = (turno: Turno) => navigate(`/silo?token=${turno.qrToken}`);

    return (
        <Card
            padded={false}
            title="Camiones con turno"
            subtitle={turnos.length === 0 ? "Ningún camión este día" : turnos.length === 1 ? "1 camión este día" : `${turnos.length} camiones este día`}
        >
            {turnos.length === 0 ? (
                <EmptyState
                    icon="truck"
                    title="Nadie tiene turno este día"
                    description="Cuando asignes un turno con la carta de porte, el camión aparece acá."
                />
            ) : (
                <>
                    <Table
                        className="turnero-solo-escritorio"
                        rows={turnos}
                        rowKey={(turno: Turno) => turno.turnoId}
                        columns={[
                            {
                                header: "Horario",
                                cell: (turno: Turno) => (
                                    <span className="turnero-horario">
                                        <strong>{turno.slotInicio}</strong> a {turno.slotFin}
                                    </span>
                                )
                            },
                            {
                                header: "Camión",
                                wrap: true,
                                cell: (turno: Turno) => (
                                    <span className="turnero-camion">
                                        <strong className="turnero-mono">{turno.patente}</strong>
                                        <span>{turno.chofer}</span>
                                    </span>
                                )
                            },
                            { header: "CTG", mono: true, cell: (turno: Turno) => turno.cpe },
                            { header: "Dársena", align: "right", cell: (turno: Turno) => turno.darsena },
                            { header: "Estado", cell: (turno: Turno) => <EstadoBadge turno={turno} /> },
                            {
                                header: "Ingreso",
                                align: "right",
                                cell: (turno: Turno) => (
                                    <IconButton
                                        icon="qr-code"
                                        variant="outline"
                                        label={`Dar ingreso a ${turno.patente}`}
                                        onClick={() => darIngreso(turno)}
                                    />
                                )
                            }
                        ]}
                    />
                    <ol className="turnero-solo-telefono turnero-filas">
                        {turnos.map((turno) => (
                            <li key={turno.turnoId}>
                                <div className="turnero-fila__cabeza">
                                    <span>
                                        <span className="turnero-fila__hora">{turno.slotInicio}</span>{" "}
                                        <span className="turnero-fila__dato">dársena {turno.darsena}</span>
                                    </span>
                                    <EstadoBadge turno={turno} />
                                </div>
                                <span className="turnero-fila__patente">{turno.patente}</span>
                                <span className="turnero-fila__dato">
                                    {turno.chofer} · CTG <span className="turnero-mono">{turno.cpe}</span>
                                </span>
                                <span>
                                    <Button variant="secondary" size="sm" iconStart="qr-code" onClick={() => darIngreso(turno)}>
                                        Dar ingreso
                                    </Button>
                                </span>
                            </li>
                        ))}
                    </ol>
                </>
            )}
        </Card>
    );
}