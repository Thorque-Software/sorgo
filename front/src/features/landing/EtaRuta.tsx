import { useRef, type CSSProperties } from "react";
import { Icon, RouteSign } from "../../design-system";
import { ATRASO_MIN, KM_ASFALTO, KM_TIERRA, KM_TOTAL, MINUTO_LLEGADA_REAL, MINUTO_TURNO, MINUTO_TURNO_CORRIDO, hora } from "./EtaEjemplo";
import { usePasoEnBucle } from "./usePasoEnBucle";
import { Cambia } from "./VistaPrevia";
import "./EtaRuta.css";

// Salida, fin del asfalto, mitad de la tierra y acopio: el CSS ubica el camión según el paso.
const DURACIONES = [1600, 2600, 3400, 4200];
const PASO_COMPLETO = 3;
const PASO_EN_TIERRA = 2;

const TURNO = hora(MINUTO_TURNO);
const LLEGADA_REAL = hora(MINUTO_LLEGADA_REAL);
const KM_ASFALTO_CON_MOJON = [0, 50, 100];

function Mojon({ km, en }: { km: number; en: number }) {
    return (
        <span className="ruta__mojon" style={{ "--en": `${en}%` } as CSSProperties}>
            {km}
        </span>
    );
}

function Asfalto() {
    return (
        <div className="ruta__tramo ruta__tramo--asfalto">
            <svg className="ruta__trazo">
                <g className="ruta__h">
                    <line className="ruta__borde" x1="0" y1="9%" x2="100%" y2="9%" />
                    <line className="ruta__eje" x1="0" y1="50%" x2="100%" y2="50%" />
                    <line className="ruta__borde" x1="0" y1="91%" x2="100%" y2="91%" />
                </g>
                <g className="ruta__v">
                    <line className="ruta__borde" x1="9%" y1="0" x2="9%" y2="100%" />
                    <line className="ruta__eje" x1="50%" y1="0" x2="50%" y2="100%" />
                    <line className="ruta__borde" x1="91%" y1="0" x2="91%" y2="100%" />
                </g>
            </svg>
            {KM_ASFALTO_CON_MOJON.map((km) => (
                <Mojon key={km} km={km} en={(km / KM_ASFALTO) * 100} />
            ))}
            <span className="ruta__placa">GPS {TURNO}</span>
        </div>
    );
}

// Huellas y charcos en porcentajes: el mismo dibujo sirve con la ruta acostada (escritorio) o parada (celular).
const CHARCOS = [
    { a: 18, b: 64, r: 1 },
    { a: 34, b: 70, r: 1.3 },
    { a: 71, b: 70, r: 0.9 },
    { a: 88, b: 38, r: 1.1 }
];

// Gotas de la lluvia de ayer sobre el tramo, en la banda de afuera para no tapar las huellas.
const GOTAS = [6, 15, 24, 33, 42, 51, 60, 69, 78, 87, 96];

function Tierra() {
    return (
        <div className="ruta__tramo ruta__tramo--tierra">
            <svg className="ruta__trazo">
                <g className="ruta__h ruta__huellas">
                    <line x1="0" y1="36%" x2="100%" y2="36%" />
                    <line x1="0" y1="64%" x2="100%" y2="64%" />
                </g>
                <g className="ruta__v ruta__huellas">
                    <line x1="36%" y1="0" x2="36%" y2="100%" />
                    <line x1="64%" y1="0" x2="64%" y2="100%" />
                </g>
                <g className="ruta__h ruta__lluvia">
                    {GOTAS.map((en) => (
                        <line key={en} x1={`${en}%`} y1="6%" x2={`${en - 1}%`} y2="20%" />
                    ))}
                </g>
                <g className="ruta__v ruta__lluvia">
                    {GOTAS.map((en) => (
                        <line key={en} x1="80%" y1={`${en - 2}%`} x2="94%" y2={`${en}%`} />
                    ))}
                </g>
                <g className="ruta__h ruta__charcos">
                    {CHARCOS.map((charco) => (
                        <ellipse key={charco.a} cx={`${charco.a}%`} cy={`${charco.b}%`} rx={26 * charco.r} ry={9 * charco.r} />
                    ))}
                </g>
                <g className="ruta__v ruta__charcos">
                    {CHARCOS.map((charco) => (
                        <ellipse key={charco.a} cx={`${charco.b}%`} cy={`${charco.a}%`} rx={9 * charco.r} ry={26 * charco.r} />
                    ))}
                </g>
            </svg>
            <Mojon km={KM_ASFALTO} en={0} />
            <Mojon km={KM_TOTAL} en={100} />
            <span className="ruta__placa ruta__placa--atraso">+{ATRASO_MIN} min</span>
        </div>
    );
}

const SILOS = [
    { x: 34, y: 34 },
    { x: 86, y: 34 },
    { x: 60, y: 86 }
];

function Acopio() {
    return (
        <div className="ruta__tramo ruta__tramo--acopio">
            <svg className="ruta__silos" viewBox="0 0 120 120">
                {SILOS.map((silo) => (
                    <g key={silo.x}>
                        <circle cx={silo.x} cy={silo.y} r="24" />
                        <circle cx={silo.x} cy={silo.y} r="10" />
                    </g>
                ))}
            </svg>
        </div>
    );
}

export function EtaRuta() {
    const ruta = useRef<HTMLDivElement>(null);
    const paso = usePasoEnBucle(DURACIONES, ruta, PASO_COMPLETO);
    const enTierra = paso >= PASO_EN_TIERRA;

    return (
        <div ref={ruta} className="ruta" data-paso={paso}>
            <ol className="ruta__capas">
                <li className="ruta__capa ruta__capa--asfalto">
                    <h3>El GPS te da las {TURNO}</h3>
                    <p>
                        OSRM mide los {KM_TOTAL} km y la velocidad normal de cada tramo. Con eso, un GPS común te dice que
                        llegás justo al turno de las {TURNO}.
                    </p>
                </li>
                <li className="ruta__capa ruta__capa--tierra">
                    <h3>Los últimos {KM_TIERRA} km son de tierra</h3>
                    <p>
                        OpenStreetMap dice de qué es cada tramo. Del km {KM_ASFALTO} al {KM_TOTAL} es tierra, y ahí el
                        camión va más despacio.
                    </p>
                </li>
                <li className="ruta__capa ruta__capa--lluvia">
                    <h3>
                        <Icon name="cloud-rain" size={24} color="var(--servicio-600)" />
                        Ayer llovió en ese tramo
                    </h3>
                    <p>Open-Meteo trae cuánto llovió. Con barro vas más lento todavía, o te tenés que desviar.</p>
                </li>
                <li className="ruta__capa ruta__capa--acopio">
                    <RouteSign
                        aria-hidden="true"
                        className="ruta__cartel"
                        destination="Acopio · Playa 3"
                        distance={`${KM_TOTAL} km`}
                        value={<Cambia valor={enTierra ? LLEGADA_REAL : TURNO} />}
                        valueLabel={<Cambia valor={enTierra ? "ETA real" : "según el GPS"} />}
                        detail={`Turno ${TURNO}`}
                    />
                    <h3>Salí {ATRASO_MIN} minutos antes</h3>
                    <p>
                        Con la tierra y la lluvia llegás a las {LLEGADA_REAL}. Sorgo te avisa a qué hora salir, y si ya
                        estás en camino, el silo te corre el turno a las {hora(MINUTO_TURNO_CORRIDO)}.
                    </p>
                </li>
            </ol>
            <div className="ruta__camino" aria-hidden="true">
                <Asfalto />
                <Tierra />
                <Acopio />
                <div className="ruta__carril">
                    <span className="ruta__camion">
                        <Icon name="truck" size={30} />
                    </span>
                </div>
            </div>
        </div>
    );
}
