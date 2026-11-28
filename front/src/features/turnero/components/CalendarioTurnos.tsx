import { useState } from "react";
import type { CSSProperties } from "react";
import { Badge, Button, Card, IconButton, SegmentedControl } from "../../../design-system";
import { formatDate } from "../../../lib/format";
import {
    diasDeCalendario,
    diaDelMes,
    etiquetaDia,
    etiquetaPeriodo,
    mismoMes,
    moverMes
} from "../calendario";
import type { VistaCalendario } from "../calendario";
import { resumenDelDia, sumarDias } from "../engine/turneroEngine";
import { FECHA_INICIO } from "../store/inMemoryRepository";
import { useTurnero } from "../store/useTurnero";

const REJILLA: CSSProperties = {
    display: "grid",
    gap: "var(--space-2)",
    gridTemplateColumns: "repeat(7, minmax(0, 1fr))"
};

const ENCABEZADO: CSSProperties = {
    color: "var(--text-muted)",
    fontSize: "var(--text-xs)",
    fontWeight: "var(--weight-semibold)",
    textAlign: "center",
    textTransform: "uppercase"
};

const CELDA: CSSProperties = {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    gap: "var(--space-1)",
    justifyContent: "center",
    minHeight: "76px",
    padding: "var(--space-2) 0"
};

const BARRA: CSSProperties = {
    alignItems: "center",
    display: "flex",
    flexWrap: "wrap",
    gap: "var(--space-2)",
    justifyContent: "space-between"
};

const CONTROLES: CSSProperties = {
    alignItems: "center",
    display: "flex",
    gap: "var(--space-2)"
};

type Props = {
    seleccionada: string;
    onSeleccionar: (fecha: string) => void;
};

export function CalendarioTurnos({ seleccionada, onSeleccionar }: Props) {
    const { estado, configurarDia } = useTurnero();
    const [vista, setVista] = useState<VistaCalendario>("semana");
    const [ancla, setAncla] = useState(seleccionada || FECHA_INICIO);
    const fechas = diasDeCalendario(ancla, vista);
    const encabezados = fechas.slice(0, 7);
    const diaSeleccionado = estado.configuracion.dias[seleccionada];

    function mover(direccion: number) {
        setAncla((actual) =>
            vista === "semana" ? sumarDias(actual, direccion * 7) : moverMes(actual, direccion)
        );
    }

    return (
        <Card
            title="Calendario de turnos"
            subtitle="Cantidad de turnos por día. Abrí o cerrá la fecha seleccionada."
            actions={
                <SegmentedControl
                    value={vista}
                    options={[
                        { value: "semana", label: "Semana" },
                        { value: "mes", label: "Mes" }
                    ]}
                    onChange={(valor) => setVista(valor as VistaCalendario)}
                    size="sm"
                    aria-label="Vista del calendario"
                />
            }
        >
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                <div style={BARRA}>
                    <div style={CONTROLES}>
                        <IconButton
                            icon="chevron-left"
                            label={vista === "semana" ? "Semana anterior" : "Mes anterior"}
                            variant="outline"
                            onClick={() => mover(-1)}
                        />
                        <Badge tone="brand" icon="calendar">
                            {etiquetaPeriodo(ancla, vista)}
                        </Badge>
                        <IconButton
                            icon="chevron-right"
                            label={vista === "semana" ? "Semana siguiente" : "Mes siguiente"}
                            variant="outline"
                            onClick={() => mover(1)}
                        />
                    </div>
                    <Button
                        size="sm"
                        variant="secondary"
                        iconStart={diaSeleccionado?.habilitado ? "x" : "check"}
                        disabled={!seleccionada}
                        onClick={() =>
                            configurarDia(seleccionada, { habilitado: !diaSeleccionado?.habilitado })
                        }
                    >
                        {diaSeleccionado?.habilitado ? "Cerrar día" : "Abrir día"}
                    </Button>
                </div>
                <div style={REJILLA}>
                    {encabezados.map((fecha) => (
                        <span key={`etiqueta-${fecha}`} style={ENCABEZADO}>
                            {etiquetaDia(fecha)}
                        </span>
                    ))}
                    {fechas.map((fecha) => {
                        const dia = estado.configuracion.dias[fecha];
                        const resumen = resumenDelDia(estado, fecha);
                        const turnosDelDia = estado.turnos.filter((turno) => turno.fecha === fecha);
                        const fueraDeMes = vista === "mes" && !mismoMes(fecha, ancla);
                        const seleccionado = fecha === seleccionada;
                        const tono = !dia
                            ? "neutral"
                            : !dia.habilitado
                              ? "warning"
                              : resumen.cuposLibres === 0
                                ? "accent"
                                : turnosDelDia.length > 0
                                  ? "success"
                                  : "neutral";
                        const estadoDia = !dia
                            ? "Sin configurar"
                            : !dia.habilitado
                              ? "Cerrado"
                              : `${turnosDelDia.length} ${turnosDelDia.length === 1 ? "turno" : "turnos"}`;
                        const detalle = !dia
                            ? "Sin cupos"
                            : !dia.habilitado
                              ? "Sin atención"
                              : `${resumen.cuposLibres}/${resumen.cuposTotales} libres`;

                        return (
                            <Button
                                key={fecha}
                                size="sm"
                                fullWidth
                                variant={seleccionado ? "secondary" : "ghost"}
                                onClick={() => onSeleccionar(fecha)}
                                aria-label={`${formatDate(`${fecha}T12:00:00`)}: ${estadoDia}. ${detalle}`}
                                aria-pressed={seleccionado}
                                style={CELDA}
                            >
                                <span style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                                    <strong style={{ color: fueraDeMes ? "var(--text-subtle)" : undefined }}>
                                        {diaDelMes(fecha)}
                                    </strong>
                                    <Badge tone={tono} dot>
                                        {estadoDia}
                                    </Badge>
                                    <span
                                        style={{
                                            color: "var(--text-muted)",
                                            fontSize: "var(--text-xs)"
                                        }}
                                    >
                                        {detalle}
                                    </span>
                                    {fecha === FECHA_INICIO ? (
                                        <span style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>
                                            hoy
                                        </span>
                                    ) : null}
                                </span>
                            </Button>
                        );
                    })}
                </div>
            </div>
        </Card>
    );
}
