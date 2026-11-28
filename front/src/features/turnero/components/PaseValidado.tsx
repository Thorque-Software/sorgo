import { Alert, Badge, Button, Card, Icon } from "../../../design-system";
import type { IngresoValidado } from "../../../api/turnero";
import { Dato } from "../../../components/Dato";
import { formatKg } from "../../../lib/format";
import { diaCorto } from "../calendario";

function textoDeLlegada({ comparacion, llegada }: IngresoValidado) {
    const { minutos, estimada } = comparacion;

    if (Math.abs(minutos) <= 5) return `Llegó ${llegada.hora}, en el horario estimado (${estimada.hora}).`;

    const cuando = minutos > 0 ? "después" : "antes";
    return `Llegó ${llegada.hora}, ${Math.abs(minutos)} min ${cuando} de lo estimado (${estimada.hora}).`;
}

// Lo que la portería ve apenas el QR entra: todos los datos del camión, el
// hueco definitivo y cómo llegó respecto de lo calculado.
export function PaseValidado({ ingreso, onCerrar }: { ingreso: IngresoValidado; onCerrar: () => void }) {
    const { turno, anterior, reubicado, aviso, llegada, viaje } = ingreso;
    const patente = viaje?.vehiculo.patenteTractor ?? turno.patente;
    const chofer = viaje ? `${viaje.chofer.apellido}, ${viaje.chofer.nombre}` : turno.chofer;

    return (
        <Card
            title="Entró al silo"
            subtitle={`${patente} · ${chofer}`}
            actions={
                <Badge tone="success" icon="circle-check">
                    Adentro
                </Badge>
            }
            footer={
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--space-3)", flexWrap: "wrap" }}>
                    <span>Registrado a las {llegada.hora}.</span>
                    <Button variant="secondary" size="sm" iconStart="qr-code" onClick={onCerrar}>
                        Escanear el próximo
                    </Button>
                </div>
            }
        >
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                <div>
                    <p style={{ margin: 0, font: "var(--weight-black) var(--text-3xl)/1 var(--font-display)" }}>
                        {turno.slotInicio}–{turno.slotFin}
                    </p>
                    <p style={{ margin: "2px 0 0", color: "var(--text-muted)" }}>
                        Dársena {turno.darsena} · {reubicado ? "primer cupo libre al llegar" : "con su turno"}
                    </p>
                </div>

                {reubicado ? (
                    <Alert tone="info" title="Le dimos el primer cupo libre">
                        Tenía el {diaCorto(anterior.fecha)} de {anterior.slotInicio}–{anterior.slotFin} en la dársena {anterior.darsena}.
                    </Alert>
                ) : null}

                {aviso ? (
                    <Alert tone="warning" title="No había otro cupo libre">
                        {aviso}
                    </Alert>
                ) : null}

                <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-2)" }}>
                    <Icon name="clock" size={18} color="var(--text-brand)" />
                    <span>{textoDeLlegada(ingreso)}</span>
                </div>

                <dl
                    style={{
                        margin: 0,
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
                        gap: "var(--space-4)"
                    }}
                >
                    <Dato etiqueta="CTG" valor={viaje?.ctg ?? turno.cpe} mono />
                    <Dato etiqueta="Grano" valor={viaje?.grano ?? turno.grano} />
                    <Dato
                        etiqueta="Carga"
                        valor={viaje?.kgADescargar ? formatKg(viaje.kgADescargar) : "Sin kilos cargados"}
                    />
                    <Dato etiqueta="Origen" valor={viaje?.origen ?? "Cargado a mano en el silo"} />
                    <Dato etiqueta="Destino" valor={viaje ? `${viaje.destino} · parada ${viaje.orden}` : "—"} />
                    <Dato etiqueta="DNI del chofer" valor={viaje?.chofer.dni ?? "—"} mono />
                    <Dato etiqueta="Acoplado" valor={viaje?.vehiculo.patenteAcoplado ?? "—"} mono />
                </dl>
            </div>
        </Card>
    );
}
