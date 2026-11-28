import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Badge, Card, RoadNotice, RouteSign } from "../../../design-system";
import { formatDate } from "../../../lib/format";
import { fila } from "../estilos";
import { resumenDelDia, turnosDelDia } from "../engine/turneroEngine";
import { Silo3DMonitor } from "../Silo3DMonitor";
import { CalendarioTurnos } from "../components/CalendarioTurnos";
import { ConfiguracionDia } from "../components/ConfiguracionDia";
import { FormularioCPE } from "../components/FormularioCPE";
import { GrillaTurnos } from "../components/GrillaTurnos";
import { TurnosDelDia } from "../components/TurnosDelDia";
import { ValidadorQR } from "../components/ValidadorQR";
import { StockDelSilo } from "../components/StockDelSilo";
import { useTurnero } from "../store/useTurnero";

export function SiloPage() {
    const [parametros] = useSearchParams();
    const { estado } = useTurnero();
    const token = parametros.get("token");
    const turnoPorToken = estado.turnos.find(
        (turno) => turno.qrToken === token || turno.turnoId === token
    );
    const fechaInicial =
        turnoPorToken?.fecha ?? Object.keys(estado.configuracion.dias).sort()[0] ?? "";
    const [seleccionada, setSeleccionada] = useState(fechaInicial);
    const dia = estado.configuracion.dias[seleccionada];
    const resumen = resumenDelDia(estado, seleccionada);
    const turnos = turnosDelDia(estado, seleccionada);
    const nivelInicial = Math.round((resumen.turnosIngresados / Math.max(resumen.cuposOcupados, 1)) * 100);
    const fechaLegible = formatDate(`${seleccionada}T12:00:00`);

    return (
        <>
            <h2 style={{ fontSize: "var(--text-xl)", margin: 0 }}>Silo / Portería</h2>
            <RouteSign
                tone="servicio"
                destination={estado.configuracion.nombre}
                distance={fechaLegible}
                value={`${resumen.cuposLibres}/${resumen.cuposTotales || 0}`}
                valueLabel="cupos libres"
                detail={`${resumen.turnosAsignados} asignados · ${resumen.turnosIngresados} ingresados · bloques de ${estado.configuracion.duracionMinutos} min`}
            />
            <RoadNotice
                title={
                    dia?.habilitado
                        ? `Ventana ${dia.apertura} - ${dia.cierre} · cupo simultáneo ${dia.cupoMaximo}`
                        : "Día cerrado: las CPE saltan al próximo día hábil"
                }
            >
                {dia?.habilitado
                    ? "Si una CPE llega fuera del rango o el bloque está lleno, el motor la ubica en el próximo cupo libre sin cambiar el orden de llegada."
                    : "Podés habilitarlo abajo. Los turnos ya asignados se respetan: el motor no permite cerrar un día con CPE confirmada."}
            </RoadNotice>
            <StockDelSilo />
            <Card title="Resumen de la fecha" subtitle={fechaLegible}>
                <div style={fila}>
                    <Badge tone="brand" icon="truck">{resumen.turnosAsignados} asignados</Badge>
                    <Badge tone="success" icon="circle-check">{resumen.turnosIngresados} ingresados</Badge>
                    <Badge tone="accent" icon="cloud-rain">{resumen.reprogramaciones} reprogramaciones</Badge>
                </div>
            </Card>
            <CalendarioTurnos seleccionada={seleccionada} onSeleccionar={setSeleccionada} />
            <ConfiguracionDia key={`configuracion-${seleccionada}`} fecha={seleccionada} />
            <FormularioCPE />
            <GrillaTurnos fecha={seleccionada} />
            <TurnosDelDia fecha={seleccionada} />
            {/* `key` lo vuelve a montar al tocar el QR de un turno en la grilla,
                para que el campo arranque con ese pase cargado. */}
            <ValidadorQR key={`validador-${token ?? ""}`} />
            <Silo3DMonitor
                key={`monitor-${seleccionada}`}
                fecha={seleccionada}
                turnos={turnos}
                nivelInicial={nivelInicial}
                nombreSilo={estado.configuracion.nombre}
            />
        </>
    );
}
