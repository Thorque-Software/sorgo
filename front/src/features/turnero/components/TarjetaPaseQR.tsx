import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Badge, Button, Card } from "../../../design-system";
import { formatDate } from "../../../lib/format";
import type { Turno } from "../engine/types";
import { useTurnero } from "../store/useTurnero";

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
    return (
        <div
            style={{
                alignItems: "baseline",
                borderBottom: "1px solid var(--border-subtle)",
                display: "flex",
                gap: "var(--space-3)",
                justifyContent: "space-between",
                padding: "var(--space-2) 0"
            }}
        >
            <span style={{ color: "var(--text-muted)", fontSize: "var(--text-sm)" }}>{etiqueta}</span>
            <span style={{ fontFamily: "var(--font-mono)", fontWeight: "var(--weight-semibold)", textAlign: "right" }}>
                {valor}
            </span>
        </div>
    );
}

export function TarjetaPaseQR({ turno }: { turno: Turno }) {
    const navigate = useNavigate();
    const { estado } = useTurnero();

    return (
        <Card
            title="Credencial de ingreso"
            subtitle={`Turno ${turno.turnoId}`}
            actions={
                <Badge tone={turno.estado === "INGRESADO" ? "success" : "brand"} dot>
                    {turno.estado === "INGRESADO" ? "Ingresado" : "En regla"}
                </Badge>
            }
        >
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                <div
                    style={{
                        background: "var(--asfalto-0)",
                        border: "1px solid var(--border-subtle)",
                        borderRadius: "var(--radius-lg)",
                        display: "grid",
                        padding: "var(--space-4)",
                        placeItems: "center"
                    }}
                >
                    <QRCodeSVG
                        value={turno.qrToken}
                        size={184}
                        level="M"
                        marginSize={4}
                        bgColor="var(--asfalto-0)"
                        fgColor="var(--asfalto-900)"
                        title={`Pase QR del turno ${turno.turnoId}`}
                    />
                </div>
                <div>
                    <Dato etiqueta="Silo destino" valor={estado.configuracion.nombre} />
                    <Dato etiqueta="Fecha" valor={formatDate(`${turno.fecha}T12:00:00`)} />
                    <Dato etiqueta="Ventana horaria" valor={`${turno.slotInicio} - ${turno.slotFin}`} />
                    <Dato etiqueta="Dársena" valor={`Dársena ${turno.darsena}`} />
                    <Dato etiqueta="Patente" valor={turno.patente} />
                    <Dato etiqueta="N° CTG" valor={turno.cpe} />
                    <Dato etiqueta="Llegada estimada" valor={`${turno.horaLlegadaEstimada} · ETA ${turno.etaMinutos} min`} />
                    <Dato etiqueta="Reprogramaciones" valor={String(turno.reprogramaciones)} />
                </div>
                <Button
                    variant="secondary"
                    iconStart="navigation"
                    fullWidth
                    onClick={() => navigate(`/turnero?token=${turno.qrToken}`)}
                >
                    Simular escaneo en portería
                </Button>
            </div>
        </Card>
    );
}
