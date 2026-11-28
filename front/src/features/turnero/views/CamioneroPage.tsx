import { useSearchParams } from "react-router-dom";
import { Card, EmptyState, RouteSign, Select } from "../../../design-system";
import { TarjetaPaseQR } from "../components/TarjetaPaseQR";
import { useTurnero } from "../store/useTurnero";

export function CamioneroPage() {
    const [parametros, setParametros] = useSearchParams();
    const { estado, ultimoTurnoId } = useTurnero();
    const solicitado = parametros.get("turnoId") ?? ultimoTurnoId;
    const turno = estado.turnos.find((item) => item.turnoId === solicitado) ?? estado.turnos[0];

    return (
        <>
            <h2 style={{ fontSize: "var(--text-xl)", margin: 0 }}>Tu pase de ingreso</h2>
            {turno ? (
                <>
                    <RouteSign
                        tone="servicio"
                        destination={estado.configuracion.nombre}
                        distance={`CTG ${turno.cpe}`}
                        value={`${turno.slotInicio} - ${turno.slotFin}`}
                        valueLabel="ventana horaria"
                        detail={`Dársena ${turno.darsena} · ${turno.patente}`}
                    />
                    <Card title="Elegí el camión" subtitle="Alterná entre las CPE con turno asignado.">
                        <Select
                            value={turno.turnoId}
                            options={estado.turnos.map((item) => ({
                                value: item.turnoId,
                                label: `${item.fecha} · ${item.patente} · ${item.slotInicio} · CTG ${item.cpe}`
                            }))}
                            onChange={(evento) => setParametros({ turnoId: evento.target.value })}
                        />
                    </Card>
                    <TarjetaPaseQR turno={turno} />
                </>
            ) : (
                <Card>
                    <EmptyState
                        icon="qr-code"
                        title="Todavía no hay pases asignados"
                        description="Cuando el silo asigne una CPE habilitada por OCR, el QR aparece acá."
                    />
                </Card>
            )}
        </>
    );
}
