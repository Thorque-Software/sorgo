import { QRCodeSVG } from "qrcode.react";
import { Alert, Badge, Card } from "../../design-system";
import type { DestinoViaje, TurnoDeParada } from "../../api/viajes";
import { formatFranjaTurno, formatKg } from "../../lib/format";

function ConQR({ turno, kg }: { turno: TurnoDeParada; kg: number | null }) {
    return (
        <Card
            title={`Turno en ${turno.silo}`}
            subtitle={kg ? `Dársena ${turno.darsena} · bajás ${formatKg(kg)}` : `Dársena ${turno.darsena}`}
            actions={
                <Badge tone="brand" dot>
                    Asignado
                </Badge>
            }
        >
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--space-3)" }}>
                <p style={{ font: "var(--weight-black) var(--text-3xl)/1 var(--font-display)" }}>{formatFranjaTurno(turno)}</p>
                {turno.reprogramaciones > 0 ? (
                    <p style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>
                        Se movió {turno.reprogramaciones} {turno.reprogramaciones === 1 ? "vez" : "veces"} porque ibas a llegar tarde.
                    </p>
                ) : null}
                <div style={{ padding: "var(--space-3)", background: "var(--asfalto-0)", border: "1px solid var(--border-subtle)", borderRadius: "var(--radius-md)" }}>
                    <QRCodeSVG value={turno.qrToken} size={200} level="M" marginSize={2} title={`Pase de ingreso a ${turno.silo}`} />
                </div>
                <p style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)", textAlign: "center" }}>
                    Mostralo en la portería. Al escanearlo, tu llegada queda registrada sola.
                </p>
            </div>
        </Card>
    );
}

// El pase va arriba, cerca del botón de paso: en la portería el camionero
// lo tiene que encontrar sin scrollear.
export function PaseDeIngreso({ destino }: { destino: DestinoViaje }) {
    if (destino.avisoTurno && !destino.turno) {
        return (
            <Alert tone="warning" title={`Todavía sin turno en ${destino.nombre}`}>
                {destino.avisoTurno}
            </Alert>
        );
    }
    if (!destino.turno) return null;

    if (destino.turno.estado === "INGRESADO") {
        return (
            <Alert tone="success" title={`Ingresaste a ${destino.turno.silo}`}>
                Dársena {destino.turno.darsena}. La portería ya validó tu pase.
            </Alert>
        );
    }

    return (
        <>
            {destino.avisoTurno ? <Alert tone="warning" title="Tu turno puede no alcanzar">{destino.avisoTurno}</Alert> : null}
            <ConQR turno={destino.turno} kg={destino.kgADescargar} />
        </>
    );
}
