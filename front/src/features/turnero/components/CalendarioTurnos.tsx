import { useState } from "react";
import type { KeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Button, CalendarMonth, Card, EmptyState, IconButton, SegmentedControl } from "../../../design-system";
import { diaCorto, diaLargo, diasDeSemana, etiquetaPeriodo, moverPeriodo } from "../calendario";
import type { VistaCalendario } from "../calendario";
import { grillaDelDia, resumenDelDia, turnosDelDia } from "../engine/turneroEngine";
import type { EstadoTurnero, GrillaSlot, Turno } from "../engine/types";
import { fechaDeHoy } from "../store/hoy";
import { useTurnero } from "../store/useTurnero";
import { ordenarPorHorario } from "./estadoTurno";
import "./turnero.css";

const HOY = fechaDeHoy();

type Props = {
    seleccionada: string;
    onSeleccionar: (fecha: string) => void;
};

type Ocupacion =
    | { tipo: "sinHorario" }
    | { tipo: "cerrado" }
    | { tipo: "abierto"; turnos: number; ocupados: number; cupos: number; libres: number };

function ocupacionDelDia(estado: EstadoTurnero, fecha: string): Ocupacion {
    const dia = estado.configuracion.dias[fecha];
    if (!dia) return { tipo: "sinHorario" };
    if (!dia.habilitado) return { tipo: "cerrado" };
    const resumen = resumenDelDia(estado, fecha);
    return {
        tipo: "abierto",
        turnos: turnosDelDia(estado, fecha).length,
        ocupados: resumen.cuposOcupados,
        cupos: resumen.cuposTotales,
        libres: resumen.cuposLibres
    };
}

const plural = (cantidad: number, singular: string, varios: string) => `${cantidad} ${cantidad === 1 ? singular : varios}`;

function describirOcupacion(ocupacion: Ocupacion): string {
    if (ocupacion.tipo === "sinHorario") return "Sin horario cargado";
    if (ocupacion.tipo === "cerrado") return "Cerrado";
    if (ocupacion.libres === 0) return `Lleno, ${plural(ocupacion.turnos, "turno", "turnos")}`;
    const turnos = ocupacion.turnos === 0 ? "Sin turnos" : plural(ocupacion.turnos, "turno", "turnos");
    return `${turnos}, ${plural(ocupacion.libres, "cupo libre", "cupos libres")} de ${ocupacion.cupos}`;
}

function CeldaMes({ ocupacion }: { ocupacion: Ocupacion }) {
    if (ocupacion.tipo === "sinHorario") return null;
    if (ocupacion.tipo === "cerrado") {
        return (
            <>
                <span className="turnero-mes__texto turnero-solo-escritorio">Cerrado</span>
                <span className="turnero-mes__compacto turnero-solo-telefono">cerr.</span>
            </>
        );
    }
    const lleno = ocupacion.libres === 0;
    const porcentaje = ocupacion.cupos ? Math.round((ocupacion.ocupados / ocupacion.cupos) * 100) : 0;
    return (
        <>
            <span className="turnero-solo-escritorio turnero-mes__detalle">
                <span className="turnero-mes__texto turnero-mes__texto--fuerte">
                    {lleno ? "Lleno" : ocupacion.turnos === 0 ? "Sin turnos" : plural(ocupacion.turnos, "turno", "turnos")}
                </span>
                <span className="turnero-barra" data-lleno={lleno ? "" : undefined}>
                    <span style={{ width: `${porcentaje}%` }} />
                </span>
                <span className="turnero-mes__texto">{ocupacion.libres} de {ocupacion.cupos} libres</span>
            </span>
            {ocupacion.turnos > 0 ? (
                <span className="turnero-mes__cuenta turnero-solo-telefono" data-lleno={lleno ? "" : undefined}>
                    {ocupacion.turnos}
                </span>
            ) : null}
        </>
    );
}

function BloqueTurno({ turno }: { turno: Turno }) {
    const ingreso = turno.estado === "INGRESADO";
    return (
        <span className="turnero-bloque" data-ingreso={ingreso ? "" : undefined}>
            <strong>{turno.patente}</strong>
            <span>
                {turno.slotInicio} · dársena {turno.darsena}
            </span>
            {ingreso ? <span>Ya ingresó</span> : null}
        </span>
    );
}

function moverConFlechas(evento: KeyboardEvent<HTMLElement>) {
    const paso = { ArrowLeft: -1, ArrowRight: 1 }[evento.key];
    if (!paso) return;
    const botones = Array.from(evento.currentTarget.querySelectorAll<HTMLButtonElement>("[data-dia-semana]"));
    const actual = botones.indexOf(document.activeElement as HTMLButtonElement);
    if (actual === -1) return;
    evento.preventDefault();
    botones[(actual + paso + botones.length) % botones.length]?.focus();
}

function Semana({ ancla, seleccionada, onSeleccionar }: { ancla: string } & Props) {
    const { estado } = useTurnero();
    const dias = diasDeSemana(ancla);
    const grillas: Record<string, GrillaSlot[]> = Object.fromEntries(dias.map((fecha) => [fecha, grillaDelDia(estado, fecha)]));
    const horas = [...new Set(dias.flatMap((fecha) => grillas[fecha].map((slot) => slot.inicio)))].sort();
    const focoSemana = dias.includes(seleccionada) ? seleccionada : dias[0];

    if (horas.length === 0) {
        return (
            <EmptyState
                icon="calendar"
                title="Esta semana no tiene días abiertos"
                description="Pasá a otra semana o abrí un día desde el mes."
            />
        );
    }

    return (
        <>
            <div className="turnero-solo-escritorio turnero-semana__marco">
                <table className="turnero-semana" aria-label={`Turnos del ${etiquetaPeriodo(ancla, "semana")}`}>
                    <thead onKeyDown={moverConFlechas}>
                        <tr>
                            <th scope="col" className="turnero-semana__esquina">
                                <span className="turnero-sr">Hora</span>
                            </th>
                            {dias.map((fecha) => (
                                <th key={fecha} scope="col">
                                    <button
                                        type="button"
                                        data-dia-semana
                                        className="turnero-semana__dia"
                                        aria-pressed={fecha === seleccionada}
                                        data-hoy={fecha === HOY ? "" : undefined}
                                        tabIndex={fecha === focoSemana ? 0 : -1}
                                        aria-label={`${diaLargo(fecha)}${fecha === HOY ? ", hoy" : ""}. ${describirOcupacion(ocupacionDelDia(estado, fecha))}`}
                                        onClick={() => onSeleccionar(fecha)}
                                    >
                                        <span>{diaCorto(fecha).split(" ")[0]}</span>
                                        <strong>{Number(fecha.slice(8))}</strong>
                                    </button>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {horas.map((hora, fila) => (
                            <tr key={hora}>
                                <th scope="row">{hora}</th>
                                {dias.map((fecha) => {
                                    const slots = grillas[fecha];
                                    if (slots.length === 0) {
                                        if (fila > 0) return null;
                                        return (
                                            <td key={fecha} rowSpan={horas.length} className="turnero-semana__cerrado">
                                                {describirOcupacion(ocupacionDelDia(estado, fecha))}
                                            </td>
                                        );
                                    }
                                    const slot = slots.find((item) => item.inicio === hora);
                                    if (!slot) return <td key={fecha} className="turnero-semana__fuera" />;
                                    return (
                                        <td key={fecha} data-elegido={fecha === seleccionada ? "" : undefined}>
                                            {slot.turnos.length === 0 ? (
                                                <span className="turnero-semana__libre">Libre</span>
                                            ) : (
                                                slot.turnos.map((turno) => <BloqueTurno key={turno.turnoId} turno={turno} />)
                                            )}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <ol className="turnero-solo-telefono turnero-semana-lista">
                {dias.map((fecha) => {
                    const turnos = ordenarPorHorario(turnosDelDia(estado, fecha));
                    return (
                        <li key={fecha}>
                            <button
                                type="button"
                                className="turnero-semana-lista__dia"
                                aria-pressed={fecha === seleccionada}
                                onClick={() => onSeleccionar(fecha)}
                            >
                                <strong>{diaLargo(fecha)}</strong>
                                <span>{describirOcupacion(ocupacionDelDia(estado, fecha))}</span>
                            </button>
                            {turnos.length > 0 ? (
                                <ul>
                                    {turnos.map((turno) => (
                                        <li key={turno.turnoId}>
                                            <span className="turnero-mono">{turno.slotInicio}</span>
                                            <strong className="turnero-mono">{turno.patente}</strong>
                                            <span>Dársena {turno.darsena}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : null}
                        </li>
                    );
                })}
            </ol>
        </>
    );
}

export function CalendarioTurnos({ seleccionada, onSeleccionar }: Props) {
    const { estado } = useTurnero();
    const [parametros] = useSearchParams();
    const [vista, setVista] = useState<VistaCalendario>(parametros.get("vista") === "semana" ? "semana" : "mes");
    const [ancla, setAncla] = useState(seleccionada || HOY);
    const titulo = etiquetaPeriodo(ancla, vista);

    function irAHoy() {
        setAncla(HOY);
        onSeleccionar(HOY);
    }

    function elegir(fecha: string) {
        setAncla(fecha);
        onSeleccionar(fecha);
    }

    return (
        <Card padded={false} aria-labelledby="turnero-calendario-titulo">
            <div className="turnero-cal__barra">
                <h2 id="turnero-calendario-titulo" className="turnero-cal__titulo" aria-live="polite">
                    {titulo}
                </h2>
                <div className="turnero-cal__controles">
                    <IconButton
                        icon="chevron-left"
                        label={vista === "semana" ? "Semana anterior" : "Mes anterior"}
                        variant="outline"
                        onClick={() => setAncla((actual) => moverPeriodo(actual, vista, -1))}
                    />
                    <Button variant="secondary" size="sm" onClick={irAHoy}>
                        Hoy
                    </Button>
                    <IconButton
                        icon="chevron-right"
                        label={vista === "semana" ? "Semana siguiente" : "Mes siguiente"}
                        variant="outline"
                        onClick={() => setAncla((actual) => moverPeriodo(actual, vista, 1))}
                    />
                    <SegmentedControl
                        value={vista}
                        options={[
                            { value: "mes", label: "Mes" },
                            { value: "semana", label: "Semana" }
                        ]}
                        onChange={(valor) => setVista(valor as VistaCalendario)}
                        size="sm"
                        aria-label="Ver por"
                        style={{ width: "auto" }}
                    />
                </div>
            </div>
            <div className="turnero-cal__cuerpo">
                {vista === "mes" ? (
                    <>
                        <CalendarMonth
                            month={ancla}
                            selected={seleccionada}
                            today={HOY}
                            onSelect={elegir}
                            onMonthChange={setAncla}
                            isDayOff={(fecha) => ocupacionDelDia(estado, fecha).tipo === "cerrado"}
                            dayLabel={(fecha) => describirOcupacion(ocupacionDelDia(estado, fecha))}
                            renderDay={(fecha) => <CeldaMes ocupacion={ocupacionDelDia(estado, fecha)} />}
                            aria-labelledby="turnero-calendario-titulo"
                        />
                        <p className="turnero-cal__leyenda">
                            <span><span className="turnero-leyenda__hoy" aria-hidden="true" />Hoy</span>
                            <span><span className="turnero-leyenda__cerrado" aria-hidden="true" />Cerrado</span>
                            <span className="turnero-solo-escritorio"><span className="turnero-leyenda__barra" aria-hidden="true" />Cupos ocupados</span>
                            <span className="turnero-solo-telefono"><span className="turnero-mes__cuenta" aria-hidden="true">3</span>Turnos del día</span>
                        </p>
                    </>
                ) : (
                    <Semana ancla={ancla} seleccionada={seleccionada} onSeleccionar={elegir} />
                )}
            </div>
        </Card>
    );
}