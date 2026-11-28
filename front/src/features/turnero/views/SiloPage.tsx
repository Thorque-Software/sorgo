import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RouteSign } from "../../../design-system";
import { diaCorto } from "../calendario";
import { resumenDelDia, turnosDelDia } from "../engine/turneroEngine";
import { Silo3DMonitor } from "../Silo3DMonitor";
import { CalendarioTurnos } from "../components/CalendarioTurnos";
import { FormularioCPE } from "../components/FormularioCPE";
import { GrillaTurnos } from "../components/GrillaTurnos";
import { TurnosDelDia } from "../components/TurnosDelDia";
import { ValidadorQR } from "../components/ValidadorQR";
import { fechaDeHoy } from "../store/hoy";
import { useTurnero } from "../store/useTurnero";

function detalleDelDia(abierto: boolean, configurado: boolean, asignados: number, ingresados: number): string {
    if (!configurado) return "Sin horario cargado";
    if (!abierto) return "Día cerrado: los turnos pasan al próximo día abierto";
    return `${asignados} por llegar · ${ingresados} ya entraron`;
}

export function SiloPage() {
    const [parametros] = useSearchParams();
    const { estado } = useTurnero();
    const token = parametros.get("token");
    const turnoPorToken = estado.turnos.find(
        (turno) => turno.qrToken === token || turno.turnoId === token
    );
    const fechaInicial =
        turnoPorToken?.fecha ?? Object.keys(estado.configuracion.dias).sort()[0] ?? fechaDeHoy();
    const [seleccionada, setSeleccionada] = useState(fechaInicial);
    const dia = estado.configuracion.dias[seleccionada];
    const resumen = resumenDelDia(estado, seleccionada);
    const turnos = turnosDelDia(estado, seleccionada);
    const nivelInicial = Math.round((resumen.turnosIngresados / Math.max(resumen.cuposOcupados, 1)) * 100);

    // En el teléfono las dos columnas se vuelven una sola y `order` intercala las piezas: primero el cartel, después el calendario.
    return (
        <div className="turnero-silo">
            <h2 className="turnero-sr">Portería</h2>
            <div className="turnero-silo__principal">
                <div style={{ order: 2 }}>
                    <CalendarioTurnos seleccionada={seleccionada} onSeleccionar={setSeleccionada} />
                </div>
                <div style={{ order: 3 }}>
                    <GrillaTurnos fecha={seleccionada} />
                </div>
                <div style={{ order: 4 }}>
                    <TurnosDelDia fecha={seleccionada} />
                </div>
                <div style={{ order: 7 }}>
                    <Silo3DMonitor
                        key={`monitor-${seleccionada}`}
                        fecha={seleccionada}
                        turnos={turnos}
                        nivelInicial={nivelInicial}
                        nombreSilo={estado.configuracion.nombre}
                    />
                </div>
            </div>
            <div className="turnero-silo__lateral">
                <div style={{ order: 1 }}>
                    <RouteSign
                        tone="servicio"
                        destination={estado.configuracion.nombre}
                        distance={diaCorto(seleccionada)}
                        value={dia?.habilitado ? String(resumen.cuposLibres) : undefined}
                        valueLabel={dia?.habilitado ? `cupos libres de ${resumen.cuposTotales}` : undefined}
                        detail={detalleDelDia(Boolean(dia?.habilitado), Boolean(dia), resumen.turnosAsignados, resumen.turnosIngresados)}
                    />
                </div>
                <div style={{ order: 5 }}>
                    {/* `key` lo vuelve a montar al tocar el QR de un turno en la grilla,
                        para que el campo arranque con ese pase cargado. */}
                    <ValidadorQR key={`validador-${token ?? ""}`} />
                </div>
                <div style={{ order: 6 }}>
                    <FormularioCPE />
                </div>
            </div>
        </div>
    );
}
