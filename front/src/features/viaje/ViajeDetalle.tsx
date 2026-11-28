import { useMemo } from "react";
import { Alert, Badge, Button, Card, KmPosts, RoadNotice, RouteSign } from "../../design-system";
import type { DestinoViaje, ViajeActual } from "../../api/viajes";
import { formatDuracion, formatHora, formatKm } from "../../lib/format";
import { RouteMap } from "./RouteMap";

// Por debajo de esto la demora por tránsito es ruido: no vale un cartel amarillo.
const DEMORA_RELEVANTE_SEGUNDOS = 5 * 60;

function kmAcumulados(destinos: DestinoViaje[]): number[] {
    let acumulado = 0;
    return destinos.map((destino) => {
        acumulado += destino.distanciaMetros;
        return Math.round(acumulado / 1000);
    });
}

function tramoMasDemorado(destinos: DestinoViaje[]): DestinoViaje {
    return destinos.reduce((peor, destino) => (destino.demoraTransitoSegundos > peor.demoraTransitoSegundos ? destino : peor));
}

function AvisoDeTransito({ viaje }: { viaje: ViajeActual }) {
    if (viaje.fuente === "osrm") {
        return (
            <Alert tone="info" title="Estimado sin tránsito en vivo">
                Los horarios suponen ruta libre. Pueden cambiar si hay demoras.
            </Alert>
        );
    }

    // Sin esta línea, "no hay demora" se confunde con "no se calculó": el
    // camionero tiene que saber que el horario ya mira el tránsito de ahora.
    if (viaje.total.demoraTransitoSegundos < DEMORA_RELEVANTE_SEGUNDOS) {
        const demora = viaje.total.demoraTransitoSegundos;
        return (
            <Alert
                tone="success"
                title={demora < 60 ? "Tránsito en vivo: sin demoras" : `Tránsito en vivo: apenas +${formatDuracion(demora)}`}
            />
        );
    }

    const peor = tramoMasDemorado(viaje.destinos);
    return (
        <RoadNotice title={`Tránsito: +${formatDuracion(viaje.total.demoraTransitoSegundos)} en el viaje`}>
            La mayor demora es llegando a {peor.nombre}. Los horarios ya la incluyen.
        </RoadNotice>
    );
}

function ParadaFila({ destino }: { destino: DestinoViaje }) {
    return (
        <li
            style={{
                display: "flex",
                alignItems: "center",
                gap: "var(--space-3)",
                padding: "var(--space-3) 0",
                borderTop: destino.orden === 1 ? "none" : "1px solid var(--border-subtle)"
            }}
        >
            <Badge tone="brand">{destino.orden}</Badge>
            <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ font: "var(--weight-bold) var(--text-lg)/var(--leading-tight) var(--font-display)" }}>
                    {destino.nombre}
                </p>
                <p style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>
                    {formatKm(destino.distanciaMetros)} · {formatDuracion(destino.duracionSegundos)}
                    {destino.demoraTransitoSegundos > 0 ? ` · +${formatDuracion(destino.demoraTransitoSegundos)} de tránsito` : ""}
                </p>
            </div>
            <div style={{ textAlign: "right" }}>
                <p style={{ font: "var(--weight-bold) var(--text-2xl)/1 var(--font-display)" }}>{formatHora(destino.llegada)}</p>
                <p style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>llegada</p>
            </div>
        </li>
    );
}

type ViajeDetalleProps = {
    viaje: ViajeActual;
    onActualizar: () => void;
};

export function ViajeDetalle({ viaje, onActualizar }: ViajeDetalleProps) {
    const [proximo] = viaje.destinos;
    const mojones = useMemo(() => [0, ...kmAcumulados(viaje.destinos)], [viaje.destinos]);
    const paradasEnMapa = useMemo(() => viaje.destinos.map(({ lat, lon, nombre }) => ({ lat, lon, nombre })), [viaje.destinos]);

    return (
        <>
            <RouteSign
                destination={proximo.nombre}
                distance={formatKm(proximo.distanciaMetros)}
                value={formatHora(proximo.llegada)}
                valueLabel="llegás"
                detail={`Salís ${formatHora(viaje.salidaPrevista)} desde ${viaje.origen.nombre}`}
            />

            <AvisoDeTransito viaje={viaje} />

            <KmPosts
                total={Math.round(viaje.total.distanciaMetros / 1000)}
                posts={mojones}
                current={0}
                currentLabel={viaje.estado === "en_curso" ? "En viaje" : "Salida"}
            />

            <RouteMap geometria={viaje.geometria} origen={viaje.origen} destinos={paradasEnMapa} />

            <Card
                title="Paradas"
                subtitle={`${viaje.destinos.length} destinos`}
                footer={
                    <span>
                        Total {formatKm(viaje.total.distanciaMetros)} · {formatDuracion(viaje.total.duracionSegundos)} · terminás{" "}
                        {formatHora(viaje.total.llegada)}
                    </span>
                }
            >
                <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
                    {viaje.destinos.map((destino) => (
                        <ParadaFila key={destino.id} destino={destino} />
                    ))}
                </ol>
            </Card>

            <p style={{ fontSize: "var(--text-sm)", color: "var(--text-muted)" }}>
                Tractor <code style={{ fontFamily: "var(--font-mono)" }}>{viaje.vehiculo.patenteTractor}</code> · Acoplado{" "}
                <code style={{ fontFamily: "var(--font-mono)" }}>{viaje.vehiculo.patenteAcoplado}</code>
                {viaje.ctg ? (
                    <>
                        {" "}
                        · CTG <code style={{ fontFamily: "var(--font-mono)" }}>{viaje.ctg}</code>
                    </>
                ) : null}
            </p>

            <Button variant="secondary" size="lg" iconStart="clock" fullWidth onClick={onActualizar}>
                Actualizar horarios
            </Button>
        </>
    );
}
