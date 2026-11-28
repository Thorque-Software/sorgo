import type { ReactNode } from "react";
import { Badge, Card } from "../../design-system";
import type { DestinoViaje, EstadoParada, ViajeDetalle as Viaje } from "../../api/viajes";
import { formatDuracion, formatFranjaTurno, formatHora, formatKg, formatKm } from "../../lib/format";

type TonoBadge = "neutral" | "brand" | "accent" | "success";

const ETIQUETAS: Record<EstadoParada, { texto: string; tono: TonoBadge }> = {
    pendiente: { texto: "Pendiente", tono: "neutral" },
    en_camino: { texto: "En camino", tono: "brand" },
    llegado: { texto: "En el lugar", tono: "accent" },
    completado: { texto: "Terminada", tono: "success" }
};

function recorridoDeParada(destino: DestinoViaje): string {
    if (destino.estado === "completado" && destino.completadoEn) return `Terminaste a las ${formatHora(destino.completadoEn)}`;
    if (destino.estado === "llegado" && destino.llegadaReal) return `Llegaste a las ${formatHora(destino.llegadaReal)}`;
    if (!destino.estimacion) return "";

    const { distanciaMetros, duracionSegundos, demoraTransitoSegundos } = destino.estimacion;
    const transito = demoraTransitoSegundos > 0 ? ` · +${formatDuracion(demoraTransitoSegundos)} de tránsito` : "";
    return `${formatKm(distanciaMetros)} · ${formatDuracion(duracionSegundos)}${transito}`;
}

function detalleDeParada(destino: DestinoViaje): string {
    const partes = [recorridoDeParada(destino)];
    if (destino.kgADescargar) partes.push(`${destino.estado === "completado" ? "Descargaste" : "Bajás"} ${formatKg(destino.kgADescargar)}`);
    if (destino.turno && destino.estado !== "completado") partes.push(`Turno ${formatFranjaTurno(destino.turno)} · dársena ${destino.turno.darsena}`);
    return partes.filter(Boolean).join(" · ");
}

function horaDeParada(destino: DestinoViaje): { hora: string; etiqueta: string } | null {
    if (destino.estado === "completado" && destino.completadoEn) return { hora: formatHora(destino.completadoEn), etiqueta: "terminaste" };
    if (destino.estado === "llegado" && destino.llegadaReal) return { hora: formatHora(destino.llegadaReal), etiqueta: "llegaste" };
    if (destino.estimacion) return { hora: formatHora(destino.estimacion.llegada), etiqueta: "llegada" };
    return null;
}

function Fila({ titulo, detalle, etiqueta, hora, apagada, separada = true }: {
    titulo: string;
    detalle: string;
    etiqueta: ReactNode;
    hora: { hora: string; etiqueta: string } | null;
    apagada: boolean;
    separada?: boolean;
}) {
    return (
        <li
            style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--space-3)",
                padding: "var(--space-3) 0",
                borderTop: separada ? "1px solid var(--border-subtle)" : "none",
                opacity: apagada ? 0.7 : 1
            }}
        >
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ marginBottom: "var(--space-1)" }}>{etiqueta}</div>
                <p style={{ font: "var(--weight-bold) var(--text-lg)/var(--leading-tight) var(--font-display)" }}>{titulo}</p>
                <p style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>{detalle}</p>
            </div>
            {hora ? (
                <div style={{ textAlign: "right" }}>
                    <p style={{ font: "var(--weight-bold) var(--text-2xl)/1 var(--font-display)" }}>{hora.hora}</p>
                    <p style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>{hora.etiqueta}</p>
                </div>
            ) : null}
        </li>
    );
}

// La salida es el primer paso del viaje aunque no sea una parada: el
// camionero la marca igual que las demás.
function FilaSalida({ viaje }: { viaje: Viaje }) {
    const salio = viaje.salidaReal !== null;
    return (
        <Fila
            titulo={viaje.origen.nombre}
            detalle={salio ? "Saliste" : "Salida prevista"}
            etiqueta={<Badge tone={salio ? "success" : "neutral"} dot>{salio ? "Salida" : "Por salir"}</Badge>}
            hora={{ hora: formatHora(viaje.salidaReal ?? viaje.salidaPrevista), etiqueta: salio ? "saliste" : "salís" }}
            apagada={salio}
            separada={false}
        />
    );
}

export function EstadoDelViaje({ viaje }: { viaje: Viaje }) {
    const completadas = viaje.destinos.filter((d) => d.estado === "completado").length;

    return (
        <Card
            title="Estado del viaje"
            subtitle={`${completadas} de ${viaje.destinos.length} paradas terminadas`}
            footer={
                viaje.ruta ? (
                    <span>
                        Faltan {formatKm(viaje.ruta.total.distanciaMetros)} · {formatDuracion(viaje.ruta.total.duracionSegundos)} · terminás{" "}
                        {formatHora(viaje.ruta.total.llegada)}
                    </span>
                ) : undefined
            }
        >
            <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>
                <FilaSalida viaje={viaje} />
                {viaje.destinos.map((destino) => (
                    <Fila
                        key={destino.id}
                        titulo={`${destino.orden}. ${destino.nombre}`}
                        detalle={detalleDeParada(destino)}
                        etiqueta={<Badge tone={ETIQUETAS[destino.estado].tono} dot>{ETIQUETAS[destino.estado].texto}</Badge>}
                        hora={horaDeParada(destino)}
                        apagada={destino.estado === "completado"}
                    />
                ))}
            </ol>
        </Card>
    );
}
