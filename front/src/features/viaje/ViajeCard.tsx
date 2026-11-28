import { Link } from "react-router-dom";
import { Card, Icon } from "../../design-system";
import type { ViajeResumen } from "../../api/viajes";
import { formatDiaYHora } from "../../lib/format";
import { EstadoViajeBadge } from "./EstadoViajeBadge";

function cuandoEs(viaje: ViajeResumen): string {
    if (viaje.estado === "finalizado" && viaje.terminadoEn) return `Terminaste ${formatDiaYHora(viaje.terminadoEn)}`;
    if (viaje.estado === "en_curso" && viaje.salidaReal) return `Saliste ${formatDiaYHora(viaje.salidaReal)}`;
    if (viaje.estado === "cancelado") return `Iba a salir ${formatDiaYHora(viaje.salidaPrevista)}`;
    return `Salís ${formatDiaYHora(viaje.salidaPrevista)}`;
}

function Paradas({ viaje }: { viaje: ViajeResumen }) {
    return (
        <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
            {viaje.destinos.map((destino) => {
                const completada = destino.estado === "completado";
                return (
                    <li
                        key={destino.id}
                        style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", color: completada ? "var(--text-muted)" : "var(--text-body)" }}
                    >
                        <Icon name={completada ? "circle-check" : "map-pin"} size={16} color={completada ? "var(--text-success)" : "var(--text-brand)"} />
                        <span style={{ flex: 1 }}>{destino.nombre}</span>
                        {destino.turno && !completada ? (
                            <span style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                                Turno {destino.turno.slotInicio} · dársena {destino.turno.darsena}
                            </span>
                        ) : null}
                    </li>
                );
            })}
        </ol>
    );
}

// Toda la tarjeta es el link: con una mano y en la cabina, el blanco tiene
// que ser grande.
export function ViajeCard({ viaje }: { viaje: ViajeResumen }) {
    const ultimo = viaje.destinos[viaje.destinos.length - 1];
    const desde = viaje.origen.nombre.replace("Acopio ", "");

    return (
        <Link to={`/viaje/${viaje.id}`} style={{ display: "block", color: "inherit", textDecoration: "none", borderRadius: "var(--radius-md)" }}>
            <Card
                title={ultimo ? `${desde} a ${ultimo.nombre}` : desde}
                subtitle={cuandoEs(viaje)}
                actions={<EstadoViajeBadge estado={viaje.estado} />}
                footer={
                    <span style={{ display: "flex", justifyContent: "space-between", gap: "var(--space-3)" }}>
                        <span>
                            {viaje.estado === "en_curso"
                                ? `${viaje.paradasCompletadas} de ${viaje.destinos.length} paradas`
                                : `${viaje.destinos.length} ${viaje.destinos.length === 1 ? "parada" : "paradas"}`}
                        </span>
                        {viaje.ctg ? <code style={{ fontFamily: "var(--font-mono)" }}>CTG {viaje.ctg}</code> : null}
                    </span>
                }
            >
                <Paradas viaje={viaje} />
            </Card>
        </Link>
    );
}
