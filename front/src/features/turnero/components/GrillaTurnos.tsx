import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge, Button, Card, EmptyState, IconButton, Table } from "../../../design-system";
import { diaLargo } from "../calendario";
import { grillaDelDia } from "../engine/turneroEngine";
import type { GrillaSlot, Turno } from "../engine/types";
import { useTurnero } from "../store/useTurnero";
import { ConfiguracionDia } from "./ConfiguracionDia";
import { estadoTurno } from "./estadoTurno";

function ocupacion(slot: GrillaSlot): { texto: string; tono: "neutral" | "brand" | "warning" } {
    if (slot.libres === 0) return { texto: "Lleno", tono: "warning" };
    return { texto: `${slot.ocupados} de ${slot.cupoMaximo}`, tono: slot.ocupados === 0 ? "neutral" : "brand" };
}

function LugarDarsena({ turno }: { turno: Turno | undefined }) {
    const navigate = useNavigate();
    const { reprogramar } = useTurnero();
    if (!turno) return <span className="turnero-fila__dato">Libre</span>;
    const estado = estadoTurno(turno);

    return (
        <span className="turnero-acciones">
            <strong className="turnero-fila__patente">{turno.patente}</strong>
            <Badge tone={estado.tono} dot>
                {estado.texto}
            </Badge>
            <Button
                variant="secondary"
                size="sm"
                iconStart="cloud-rain"
                disabled={turno.estado === "INGRESADO"}
                onClick={() => reprogramar(turno.turnoId, 60)}
            >
                Correr 1 h por lluvia
            </Button>
            <IconButton
                icon="qr-code"
                variant="outline"
                label={`Dar ingreso a ${turno.patente}`}
                onClick={() => navigate(`/silo?token=${turno.qrToken}`)}
            />
        </span>
    );
}

type FilaGrilla =
    | { tipo: "bloque"; slot: GrillaSlot }
    | { tipo: "libres"; desde: string; hasta: string; bloques: number };

// Las horas sin ningún camión se juntan en una fila: veinte renglones de "Libre" tapan los turnos que importan.
function agruparLibres(grilla: GrillaSlot[]): FilaGrilla[] {
    return grilla.reduce<FilaGrilla[]>((filas, slot) => {
        const anterior = filas.at(-1);
        if (slot.ocupados > 0) return [...filas, { tipo: "bloque", slot }];
        if (anterior?.tipo === "libres" && anterior.hasta === slot.inicio) {
            return [...filas.slice(0, -1), { ...anterior, hasta: slot.fin, bloques: anterior.bloques + 1 }];
        }
        return [...filas, { tipo: "libres", desde: slot.inicio, hasta: slot.fin, bloques: 1 }];
    }, []);
}

const textoLibres = () => "Todas las dársenas libres";

function describirDia(abierto: boolean, configurado: boolean, detalle: string): string {
    if (!configurado) return "Sin horario cargado";
    return abierto ? detalle : "Cerrado para descargas";
}

export function GrillaTurnos({ fecha }: { fecha: string }) {
    const { estado, configurarDia } = useTurnero();
    const [editando, setEditando] = useState(false);
    const grilla = grillaDelDia(estado, fecha);
    const filas = agruparLibres(grilla);
    const dia = estado.configuracion.dias[fecha];
    const darsenas = dia?.darsenas ?? [];
    const detalle = dia
        ? `Abierto de ${dia.apertura} a ${dia.cierre} · ${darsenas.length === 1 ? "1 dársena" : `${darsenas.length} dársenas`} · turnos de ${estado.configuracion.duracionMinutos} min`
        : "";

    return (
        <Card padded={false} title={diaLargo(fecha)} subtitle={describirDia(Boolean(dia?.habilitado), Boolean(dia), detalle)}>
            <div className="turnero-acciones turnero-dia__barra">
                {dia ? (
                    <Button
                        variant="secondary"
                        size="sm"
                        iconStart={dia.habilitado ? "x" : "check"}
                        onClick={() => configurarDia(fecha, { habilitado: !dia.habilitado })}
                    >
                        {dia.habilitado ? "Cerrar el día" : "Abrir el día"}
                    </Button>
                ) : null}
                <Button variant="secondary" size="sm" iconStart="clock" onClick={() => setEditando(true)}>
                    Horario y dársenas
                </Button>
            </div>
            {grilla.length === 0 ? (
                <EmptyState
                    icon="calendar"
                    title={dia ? "El día está cerrado" : "Este día no tiene horario"}
                    description={
                        dia
                            ? "Si una carta de porte sale para este día, el turno pasa al próximo día abierto."
                            : "Cargá el horario y las dársenas para dar turnos."
                    }
                />
            ) : (
                <>
                    <Table
                        className="turnero-solo-escritorio"
                        rows={filas}
                        rowKey={(fila: FilaGrilla) => (fila.tipo === "bloque" ? fila.slot.inicio : fila.desde)}
                        aria-label={`Cupos del ${diaLargo(fecha)}`}
                        columns={[
                            {
                                header: "Horario",
                                width: 120,
                                cell: (fila: FilaGrilla) => (
                                    <span className="turnero-horario">
                                        <strong>{fila.tipo === "bloque" ? fila.slot.inicio : fila.desde}</strong> a{" "}
                                        {fila.tipo === "bloque" ? fila.slot.fin : fila.hasta}
                                    </span>
                                )
                            },
                            {
                                header: "Ocupación",
                                width: 110,
                                cell: (fila: FilaGrilla) => {
                                    if (fila.tipo === "libres") return <span className="turnero-fila__dato">{textoLibres()}</span>;
                                    const estadoCupo = ocupacion(fila.slot);
                                    return (
                                        <Badge tone={estadoCupo.tono} dot>
                                            {estadoCupo.texto}
                                        </Badge>
                                    );
                                }
                            },
                            ...darsenas.map((numero) => ({
                                header: `Dársena ${numero}`,
                                wrap: true,
                                cell: (fila: FilaGrilla) =>
                                    fila.tipo === "libres" ? null : (
                                        <LugarDarsena turno={fila.slot.turnos.find((turno) => turno.darsena === numero)} />
                                    )
                            }))
                        ]}
                    />
                    <ol className="turnero-solo-telefono turnero-filas" aria-label={`Cupos del ${diaLargo(fecha)}`}>
                        {filas.map((fila) => {
                            if (fila.tipo === "libres") {
                                return (
                                    <li key={fila.desde} className="turnero-fila--libre">
                                        <span>
                                            <span className="turnero-fila__hora">{fila.desde}</span>{" "}
                                            <span className="turnero-fila__dato">a {fila.hasta}</span>
                                        </span>
                                        <span className="turnero-fila__dato">{textoLibres()}</span>
                                    </li>
                                );
                            }
                            const { slot } = fila;
                            const estadoCupo = ocupacion(slot);
                            return (
                                <li key={slot.inicio}>
                                    <div className="turnero-fila__cabeza">
                                        <span>
                                            <span className="turnero-fila__hora">{slot.inicio}</span>{" "}
                                            <span className="turnero-fila__dato">a {slot.fin}</span>
                                        </span>
                                        <Badge tone={estadoCupo.tono} dot>
                                            {estadoCupo.texto}
                                        </Badge>
                                    </div>
                                    {darsenas.map((numero) => {
                                        const turno = slot.turnos.find((item) => item.darsena === numero);
                                        return (
                                            <div key={numero} className="turnero-fila__lugar" data-libre={turno ? undefined : ""}>
                                                <span className="turnero-fila__dato">Dársena {numero}</span>
                                                <LugarDarsena turno={turno} />
                                            </div>
                                        );
                                    })}
                                </li>
                            );
                        })}
                    </ol>
                </>
            )}
            {editando ? <ConfiguracionDia fecha={fecha} onCerrar={() => setEditando(false)} /> : null}
        </Card>
    );
}