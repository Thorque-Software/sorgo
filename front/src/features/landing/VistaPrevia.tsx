import { useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Badge, BrandLockup, Button, Icon, KmPosts, RoadNotice, RouteSign } from "../../design-system";
import { URL_DEMO_TURNERO } from "./contenido";
import { ATRASO_MIN, KM_TIERRA, MINUTO_LLEGADA_REAL, MINUTO_TURNO, MINUTO_TURNO_CORRIDO, hora } from "./EtaEjemplo";
import { usePasoEnBucle } from "./usePasoEnBucle";

const TURNO = hora(MINUTO_TURNO);
const LLEGADA_REAL = hora(MINUTO_LLEGADA_REAL);
const TURNO_CORRIDO = hora(MINUTO_TURNO_CORRIDO);
const MARGEN = `Te sobran ${MINUTO_TURNO_CORRIDO - MINUTO_LLEGADA_REAL} minutos`;
const AVISO_CORRIDO = `El silo te corrió el turno a las ${TURNO_CORRIDO}.`;

// El viaje de ejemplo de toda la página: el GPS dice que llega justo y, al tomar el tramo de tierra mojada, aparece el atraso.
const PASOS = [
    { ms: 2800, km: 40, llegada: TURNO, segun: "según el GPS", turno: TURNO, detalle: "Sin contar la tierra mojada", aviso: null, lintiEnRegla: false, pase: false },
    { ms: 3000, km: 56, llegada: LLEGADA_REAL, segun: "llegás", turno: TURNO, detalle: `Llegás ${ATRASO_MIN} minutos tarde`, aviso: `No llegás al turno de las ${TURNO}.`, lintiEnRegla: false, pase: false },
    { ms: 2800, km: 56, llegada: LLEGADA_REAL, segun: "llegás", turno: TURNO_CORRIDO, detalle: MARGEN, aviso: AVISO_CORRIDO, lintiEnRegla: false, pase: false },
    { ms: 2600, km: 92, llegada: LLEGADA_REAL, segun: "llegás", turno: TURNO_CORRIDO, detalle: MARGEN, aviso: AVISO_CORRIDO, lintiEnRegla: true, pase: false },
    { ms: 3600, km: 92, llegada: LLEGADA_REAL, segun: "llegás", turno: TURNO_CORRIDO, detalle: MARGEN, aviso: AVISO_CORRIDO, lintiEnRegla: true, pase: true }
] as const;

const DURACIONES = PASOS.map((paso) => paso.ms);
// Con movimiento reducido queda el estado con más información: turno corrido y papeles en regla.
const PASO_QUIETO = 3;

export const DESCRIPCION_VISTA_PREVIA = `Ejemplo de la app en el celular: en el km 56 Sorgo suma los ${KM_TIERRA} km de tierra mojada, el ETA real pasa de ${TURNO} a ${LLEGADA_REAL}, el silo corre el turno de ${TURNO} a ${TURNO_CORRIDO}, la LiNTI queda en regla y aparece el QR de ingreso.`;

// La clave remonta el texto cuando cambia, y la animación de entrada marca qué dato se movió.
export function Cambia({ valor }: { valor: string }) {
    return (
        <span key={valor} className="landing-cambia">
            {valor}
        </span>
    );
}

export function VistaPrevia() {
    const telefono = useRef<HTMLDivElement>(null);
    const paso = PASOS[usePasoEnBucle(DURACIONES, telefono, PASO_QUIETO)];

    return (
        <div ref={telefono} className="landing-telefono" inert aria-hidden="true">
            <div className="landing-telefono__pantalla">
                <div className="landing-telefono__barra">
                    <BrandLockup height={20} />
                    <Badge tone="neutral">Ejemplo</Badge>
                </div>
                <RouteSign
                    destination="Acopio · Playa 3"
                    distance="146 km"
                    value={<Cambia valor={paso.llegada} />}
                    valueLabel={
                        <>
                            <Cambia valor={paso.segun} /> · turno <Cambia valor={paso.turno} />
                        </>
                    }
                    detail={<Cambia valor={paso.detalle} />}
                />
                <KmPosts total={146} posts={[0, 50, 100, 146]} current={paso.km} currentLabel={`Km ${paso.km}`} />
                <div className="landing-telefono__avisos">
                    <p className="landing-telefono__despejado" data-oculto={paso.aviso !== null || undefined}>
                        <Icon name="sun" size={20} />
                        Sin avisos en el camino
                    </p>
                    <RoadNotice
                        className="landing-telefono__aviso"
                        data-oculto={paso.aviso === null || undefined}
                        title={`${KM_TIERRA} km de tierra mojada: +${ATRASO_MIN} min`}
                    >
                        <Cambia valor={paso.aviso ?? ""} />
                    </RoadNotice>
                </div>
                <ul className="landing-telefono__docs">
                    <li>
                        <span>Licencia clase E.1</span>
                        <Badge tone="success" dot>
                            En regla
                        </Badge>
                    </li>
                    <li>
                        <span>LiNTI</span>
                        <Badge key={String(paso.lintiEnRegla)} className="landing-cambia" tone={paso.lintiEnRegla ? "success" : "warning"} dot>
                            {paso.lintiEnRegla ? "En regla" : "Vence en 5 días"}
                        </Badge>
                    </li>
                    <li>
                        <span>Carta de porte</span>
                        <Badge tone="success" dot>
                            CTG activo
                        </Badge>
                    </li>
                </ul>
                <Button fullWidth iconStart="qr-code" disabled={!paso.lintiEnRegla}>
                    Mostrar QR de ingreso
                </Button>
                <div className="landing-telefono__pase" data-oculto={!paso.pase || undefined}>
                    <QRCodeSVG value={URL_DEMO_TURNERO} size={136} level="M" marginSize={1} bgColor="var(--asfalto-0)" fgColor="var(--asfalto-900)" />
                    <div className="landing-telefono__pase-datos">
                        <Badge tone="success" dot>
                            Pase válido
                        </Badge>
                        <p className="landing-telefono__pase-turno">Turno {TURNO_CORRIDO}</p>
                        <p>Playa 3 · Dársena 2</p>
                        <p>
                            Patente <code>AC 482 KD</code>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
