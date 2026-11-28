import { useMemo, useState } from "react";
import { Alert, Button, KmPosts, RoadNotice, RouteSign } from "../../design-system";
import type { DestinoViaje, PasoViaje, RutaPendiente, ViajeDetalle as Viaje } from "../../api/viajes";
import { formatDuracion, formatFranjaTurno, formatHora, formatKm } from "../../lib/format";
import { PaseDeIngreso } from "./PaseDeIngreso";
import { RouteMap } from "./RouteMap";
import type { ParadaEnMapa } from "./RouteMap";
import { MapaGrande } from "./MapaGrande";
import { EstadoDelViaje } from "./EstadoDelViaje";

// Por debajo de esto la demora por tránsito es ruido: no vale un cartel amarillo.
const DEMORA_RELEVANTE_SEGUNDOS = 5 * 60;

// En 390 px dos mojones a menos de ~15 % del total se pisan (dos paradas a
// 8 km en un viaje de 150): se deja el más lejano, que es el que importa.
const SEPARACION_MINIMA = 0.15;

function mojonesLegibles(kms: number[], total: number): number[] {
    const minimo = total * SEPARACION_MINIMA;
    const intermedios = kms.slice(0, -1).filter((km) => km >= minimo && total - km >= minimo);
    return [0, ...intermedios, total];
}

function kmAcumulados(destinos: DestinoViaje[]): number[] {
    let acumulado = 0;
    return destinos.flatMap((destino) => {
        if (!destino.estimacion) return [];
        acumulado += destino.estimacion.distanciaMetros;
        return [Math.round(acumulado / 1000)];
    });
}

function AvisoDeTransito({ ruta, destinos }: { ruta: RutaPendiente; destinos: DestinoViaje[] }) {
    if (ruta.fuente === "osrm") {
        return (
            <Alert tone="info" title="Estimado sin tránsito en vivo">
                Los horarios suponen ruta libre. Pueden cambiar si hay demoras.
            </Alert>
        );
    }

    const demora = ruta.total.demoraTransitoSegundos;
    // Sin esta línea, "no hay demora" se confunde con "no se calculó": el
    // camionero tiene que saber que el horario ya mira el tránsito de ahora.
    if (demora < DEMORA_RELEVANTE_SEGUNDOS) {
        return <Alert tone="success" title={demora < 60 ? "Tránsito en vivo: sin demoras" : `Tránsito en vivo: apenas +${formatDuracion(demora)}`} />;
    }

    const peor = destinos.reduce((a, b) => ((b.estimacion?.demoraTransitoSegundos ?? 0) > (a.estimacion?.demoraTransitoSegundos ?? 0) ? b : a));
    return (
        <RoadNotice title={`Tránsito: +${formatDuracion(demora)} en lo que falta`}>
            La mayor demora está antes de llegar a {peor.nombre}. Los horarios ya la incluyen.
        </RoadNotice>
    );
}

// El cartel cambia con el paso: yendo a una parada muestra la llegada
// estimada; parado en ella, a qué hora llegó (en azul, como todo lo que pasa
// en el acopio).
function CartelPrincipal({ viaje }: { viaje: Viaje }) {
    const indice = viaje.destinos.findIndex((d) => d.estado !== "completado");
    const actual = viaje.destinos[indice];
    if (!actual) {
        const ultimo = viaje.destinos[viaje.destinos.length - 1];
        return (
            <RouteSign
                tone="servicio"
                destination="Viaje terminado"
                value={ultimo?.completadoEn ? formatHora(ultimo.completadoEn) : undefined}
                valueLabel="terminaste"
                detail={`${viaje.destinos.length} ${viaje.destinos.length === 1 ? "parada terminada" : "paradas terminadas"}`}
            />
        );
    }

    if (actual.estado === "llegado") {
        const siguiente = viaje.destinos[indice + 1];
        return (
            <RouteSign
                tone="servicio"
                destination={actual.nombre}
                value={actual.llegadaReal ? formatHora(actual.llegadaReal) : undefined}
                valueLabel="llegaste"
                detail={siguiente ? `Después seguís a ${siguiente.nombre}` : "Es tu última parada"}
            />
        );
    }

    // En una terminal lo que manda es el turno: si lo tiene, el cartel lo dice.
    const desde = viaje.estado === "planificado" ? `Salís ${formatHora(viaje.salidaPrevista)} desde ${viaje.origen.nombre}` : `Desde ${viaje.ruta?.partida ?? viaje.origen.nombre}`;
    const detalle = actual.turno ? `Turno ${formatFranjaTurno(actual.turno)} · Dársena ${actual.turno.darsena}` : desde;

    return (
        <RouteSign
            destination={actual.nombre}
            distance={actual.estimacion ? formatKm(actual.estimacion.distanciaMetros) : undefined}
            value={actual.estimacion ? formatHora(actual.estimacion.llegada) : undefined}
            valueLabel="llegás"
            detail={detalle}
        />
    );
}

const BOTONES_DE_PASO = {
    salir: { icono: "navigation", texto: (viaje: Viaje) => `Salí de ${viaje.origen.nombre}` },
    llegar: { icono: "map-pin", texto: (_: Viaje, destino?: string) => `Llegué a ${destino}` },
    completar: { icono: "check", texto: (_: Viaje, destino?: string) => `Terminé en ${destino}` }
};

function BotonDePaso({ viaje, paso, enviando, onAvanzar }: {
    viaje: Viaje;
    paso: PasoViaje;
    enviando: boolean;
    onAvanzar: (clave: string) => void;
}) {
    const boton = BOTONES_DE_PASO[paso.tipo];
    const destino = paso.tipo === "salir" ? undefined : paso.destino.nombre;
    return (
        <Button size="lg" fullWidth iconStart={boton.icono} loading={enviando} onClick={() => onAvanzar(paso.clave)}>
            {boton.texto(viaje, destino)}
        </Button>
    );
}

type ViajeDetalleProps = {
    viaje: Viaje;
    urlTransito: string | null;
    enviando: boolean;
    onAvanzar: (clave: string) => void;
    onActualizar: () => void;
};

export function ViajeDetalle({ viaje, urlTransito, enviando, onAvanzar, onActualizar }: ViajeDetalleProps) {
    const [mapaGrande, setMapaGrande] = useState(false);
    const paradaActual = viaje.destinos.find((d) => d.estado !== "completado");
    const geometria = useMemo(() => viaje.ruta?.geometria ?? [], [viaje.ruta]);
    const paradas = useMemo<ParadaEnMapa[]>(
        () => viaje.destinos.map(({ lat, lon, nombre, estado }) => ({ lat, lon, nombre, cerrada: estado === "completado" })),
        [viaje.destinos]
    );
    const totalKm = viaje.ruta ? Math.round(viaje.ruta.total.distanciaMetros / 1000) : 0;
    const mojones = useMemo(() => mojonesLegibles(kmAcumulados(viaje.destinos), totalKm), [viaje.destinos, totalKm]);

    return (
        <>
            <CartelPrincipal viaje={viaje} />

            {viaje.siguientePaso ? (
                <BotonDePaso viaje={viaje} paso={viaje.siguientePaso} enviando={enviando} onAvanzar={onAvanzar} />
            ) : null}

            {paradaActual ? <PaseDeIngreso destino={paradaActual} /> : null}

            {viaje.ruta ? <AvisoDeTransito ruta={viaje.ruta} destinos={viaje.destinos} /> : null}

            {viaje.ruta ? (
                <KmPosts total={totalKm} posts={mojones} current={0} currentLabel={viaje.estado === "en_curso" ? "Ahora" : "Salida"} />
            ) : null}

            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                <div style={{ borderRadius: "var(--radius-md)", border: "1px solid var(--border-default)", overflow: "hidden" }}>
                    <RouteMap geometria={geometria} origen={viaje.origen} paradas={paradas} alto={240} />
                </div>
                <Button variant="secondary" iconStart="route" fullWidth onClick={() => setMapaGrande(true)}>
                    {urlTransito ? "Ver mapa grande con tránsito" : "Ver mapa grande"}
                </Button>
            </div>

            <EstadoDelViaje viaje={viaje} />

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

            {viaje.ruta ? (
                <Button variant="secondary" size="lg" iconStart="clock" fullWidth onClick={onActualizar}>
                    Actualizar horarios
                </Button>
            ) : null}

            {mapaGrande ? (
                <MapaGrande
                    geometria={geometria}
                    origen={viaje.origen}
                    paradas={paradas}
                    urlTransito={urlTransito}
                    onCerrar={() => setMapaGrande(false)}
                />
            ) : null}
        </>
    );
}
