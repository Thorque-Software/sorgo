import { Link, useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Badge, BrandLockup, Button, Card, Icon, RoadNotice, RouteSign } from "../../design-system";
import { BarraDeViaje } from "./BarraDeViaje";
import { DescargaSeccion } from "./DescargaSeccion";
import {
    ACCESOS_HERO,
    ESTADOS,
    FUENTES_ETA,
    IDS_TRAMOS,
    LEGAJO,
    PASOS_PAPELES,
    PASOS_TURNERO,
    PLANES,
    PROBLEMAS,
    ROLES,
    TRAMOS,
    TURNOS_DEL_DIA
} from "./contenido";
import { useTramoActual } from "./useTramoActual";
import { VistaPrevia } from "./VistaPrevia";
import "./LandingPage.css";

const NAVEGACION = [
    { href: "#eta", texto: "ETA real" },
    { href: "#papeles", texto: "Papeles" },
    { href: "#turnero", texto: "Turnero" },
    { href: "#precios", texto: "Precios" }
];

// El QR apunta a la demo real: quien lo escanee desde la pantalla abre el turnero en el celular.
const URL_DEMO_TURNERO = new URL("/turnero", window.location.href).href;

function AccionesPrincipales() {
    const navigate = useNavigate();
    return (
        <div className="landing-acciones">
            <Button size="lg" variant="accent" iconEnd="arrow-right" onClick={() => navigate("/turnero")}>
                Ver el turnero
            </Button>
            <Button size="lg" variant="secondary" onClick={() => navigate("/login")}>
                Ingresar
            </Button>
        </div>
    );
}

function Carril() {
    return (
        <svg className="landing-carril" viewBox="0 0 2400 8" preserveAspectRatio="none" aria-hidden="true">
            <line x1="0" y1="4" x2="2400" y2="4" />
        </svg>
    );
}

export function LandingPage() {
    const navigate = useNavigate();
    const idTramo = useTramoActual(IDS_TRAMOS);
    const tramo = TRAMOS.find((candidato) => candidato.id === idTramo) ?? TRAMOS[0];

    return (
        <div className="landing">
            <header className="landing-header">
                <div className="landing-container landing-header__inner">
                    <Link to="/" aria-label="Sorgo, ir al inicio" className="landing-header__marca">
                        <BrandLockup height={26} inverse />
                    </Link>
                    <nav className="landing-header__nav" aria-label="Secciones">
                        {NAVEGACION.map((item) => (
                            <a key={item.href} href={item.href}>
                                {item.texto}
                            </a>
                        ))}
                    </nav>
                    <Button size="sm" variant="secondary" onClick={() => navigate("/login")}>
                        Ingresar
                    </Button>
                </div>
            </header>

            <main>
                <section className="landing-hero landing-cartel" id="inicio" aria-labelledby="titulo-inicio">
                    <div className="landing-container landing-hero__grid">
                        <div className="landing-hero__texto">
                            <h1 id="titulo-inicio" className="landing-entra" data-orden="0">
                                Llegá al silo a tiempo y con los papeles en regla.
                            </h1>
                            <p className="landing-hero__bajada landing-entra" data-orden="1">
                                Sorgo calcula tu llegada con el estado real del camino, revisa tus papeles con IA y te da un
                                turno con QR en el acopio. Si llueve y te atrasás, el turno se corre con vos.
                            </p>
                            <div className="landing-entra" data-orden="2">
                                <AccionesPrincipales />
                                <p className="landing-hero__nota">
                                    Hecho en la Aleph Hackathon Rosario, track Logística. El turnero es una demo pública y
                                    no necesitás cuenta.
                                </p>
                            </div>
                            <ul className="landing-hero__accesos landing-entra" data-orden="3">
                                {ACCESOS_HERO.map((acceso) => (
                                    <li key={acceso.href}>
                                        <a href={acceso.href}>
                                            <span>{acceso.texto}</span>
                                            <Icon name="arrow-right" size={22} />
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="landing-hero__app landing-entra" data-orden="2">
                            <VistaPrevia />
                        </div>
                    </div>
                </section>

                <section className="landing-seccion landing-problema" id="problema" aria-labelledby="titulo-problema">
                    <div className="landing-container">
                        <div className="landing-encabezado">
                            <h2 id="titulo-problema">Hoy el turno se pierde en el camino al puerto</h2>
                            <p>
                                El chofer sale con su banda horaria y su carta de porte. En el camino lo frenan la lluvia, el
                                ripio y la cola de la playa, y cada demora puede costarle el turno.
                            </p>
                        </div>
                    </div>
                    <Carril />
                    <div className="landing-container">
                        <ul className="landing-problema__lista">
                            {PROBLEMAS.map((problema) => (
                                <li key={problema.titulo}>
                                    <Icon name="triangle-alert" size={28} color="var(--senal-400)" />
                                    <h3>{problema.titulo}</h3>
                                    <p>{problema.texto}</p>
                                    <p className="landing-problema__fuentes">
                                        Fuente:{" "}
                                        {problema.fuentes.map((fuente, indice) => (
                                            <span key={fuente.href}>
                                                {indice > 0 ? ", " : null}
                                                <a href={fuente.href} target="_blank" rel="noreferrer">
                                                    {fuente.nombre}
                                                </a>
                                            </span>
                                        ))}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className="landing-seccion" id="eta" aria-labelledby="titulo-eta">
                    <div className="landing-container">
                        <div className="landing-encabezado">
                            <h2 id="titulo-eta">ETA real, con la tierra y la lluvia en la cuenta</h2>
                            <p>
                                Un GPS común calcula todo el viaje como si fuera asfalto seco. Sorgo cruza tres fuentes de
                                datos y suma solo los minutos que perdés por ir más despacio o tomar un desvío. El chofer
                                sabe a qué hora sale y no pierde el turno en el silo.
                            </p>
                        </div>

                        <div className="landing-eta__comparacion">
                            <div className="landing-eta__gps">
                                <div className="landing-eta__gps-cabeza">
                                    <Icon name="navigation" size={20} />
                                    <h3>GPS común</h3>
                                </div>
                                <p className="landing-eta__gps-valor">1 h 40</p>
                                <p>Asume ruta asfaltada y velocidad normal en los 146 km.</p>
                            </div>
                            <div className="landing-eta__sorgo">
                                <RouteSign
                                    destination="Acopio · Playa 3"
                                    distance="146 km"
                                    value="2 h 12"
                                    valueLabel="ETA real"
                                    detail="131 km de asfalto y 15 km de tierra"
                                />
                                <RoadNotice title="15 km de tierra y llovió ayer: +32 min">
                                    Sorgo suma solo lo que tardás de más en ese tramo y le avisa al silo.
                                </RoadNotice>
                            </div>
                            <div className="landing-tramo" role="img" aria-label="Recorrido de 146 km: 131 km de asfalto y 15 km de tierra">
                                <div className="landing-tramo__via">
                                    <span className="landing-tramo__asfalto" />
                                    <span className="landing-tramo__tierra" />
                                </div>
                                <div className="landing-tramo__etiquetas" aria-hidden="true">
                                    <span>131 km de asfalto</span>
                                    <span>15 km de tierra</span>
                                </div>
                            </div>
                            <Badge tone="neutral" className="landing-eta__ejemplo">
                                Ejemplo
                            </Badge>
                        </div>

                        <ul className="landing-eta__fuentes" aria-label="Fuentes de datos del ETA real">
                            {FUENTES_ETA.map((fuente) => (
                                <li key={fuente.nombre} className="landing-placa">
                                    <h3>{fuente.nombre}</h3>
                                    <p>{fuente.texto}</p>
                                </li>
                            ))}
                        </ul>

                        <ul className="landing-eta__extras">
                            <li>
                                <Icon name="cloud-rain" size={24} color="var(--servicio-600)" />
                                <div>
                                    <h3>Recomendaciones según el clima</h3>
                                    <p>Si viene lluvia, Sorgo te avisa antes de salir para que ajustes la hora o el camino.</p>
                                </div>
                            </li>
                            <li>
                                <Icon name="route" size={24} color="var(--ruta-600)" />
                                <div>
                                    <h3>Viajes optimizados con IA</h3>
                                    <p>La IA ayuda al transporte a armar cada viaje con el ETA real a la vista.</p>
                                </div>
                            </li>
                        </ul>
                    </div>
                </section>

                <section className="landing-seccion landing-papeles" id="papeles" aria-labelledby="titulo-papeles">
                    <div className="landing-container landing-dos-columnas">
                        <div>
                            <div className="landing-encabezado">
                                <h2 id="titulo-papeles">Papeles en regla antes de salir</h2>
                                <p>
                                    Sacás una foto del documento, Sorgo lo lee por OCR y la IA lo valida. Con todo en regla,
                                    Sorgo habilita tu QR de ingreso. El transporte ve lo mismo desde la oficina.
                                </p>
                            </div>
                            <ol className="landing-pasos">
                                {PASOS_PAPELES.map((paso) => (
                                    <li key={paso.titulo}>
                                        <h3>{paso.titulo}</h3>
                                        <p>{paso.texto}</p>
                                    </li>
                                ))}
                            </ol>
                        </div>
                        <Card
                            title="Legajo del viaje"
                            subtitle={
                                <>
                                    Patente <code>AC 482 KD</code>
                                </>
                            }
                            actions={<Badge tone="neutral">Ejemplo</Badge>}
                            footer="El QR de ingreso se habilita con todos los papeles en regla."
                        >
                            <div className="landing-legajo">
                                {LEGAJO.map((grupo) => (
                                    <div key={grupo.grupo} className="landing-legajo__grupo">
                                        <h4>{grupo.grupo}</h4>
                                        <ul>
                                            {grupo.documentos.map((documento) => (
                                                <li key={documento.nombre}>
                                                    <div>
                                                        <span>{documento.nombre}</span>
                                                        {documento.nota ? <small>{documento.nota}</small> : null}
                                                    </div>
                                                    <Badge tone={ESTADOS[documento.estado].tono} dot>
                                                        {ESTADOS[documento.estado].texto}
                                                    </Badge>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </div>
                </section>

                <section className="landing-seccion landing-turnero" id="turnero" aria-labelledby="titulo-turnero">
                    <div className="landing-container landing-dos-columnas">
                        <div>
                            <div className="landing-encabezado">
                                <h2 id="titulo-turnero">Turnero dinámico con QR para silos</h2>
                                <p>
                                    Con la carta de porte y el ETA real, el silo sabe quién llega y a qué hora antes de que el
                                    camión toque la portería.
                                </p>
                            </div>
                            <ol className="landing-pasos">
                                {PASOS_TURNERO.map((paso) => (
                                    <li key={paso}>
                                        <p>{paso}</p>
                                    </li>
                                ))}
                            </ol>
                            <p className="landing-turnero__cara">
                                <Icon name="scan-face" size={20} />
                                <span>El escaneo de cara en portería es una idea posible para más adelante. Hoy no está.</span>
                            </p>
                            <div className="landing-turnero__demo">
                                <Button size="lg" iconEnd="arrow-right" onClick={() => navigate("/turnero")}>
                                    Probar el turnero
                                </Button>
                                <p>En la demo cargás una CPE, simulás un atraso por lluvia y validás el pase en portería.</p>
                            </div>
                        </div>
                        <div className="landing-turnero__tablero">
                            <RouteSign
                                tone="servicio"
                                destination="Acopio · Dársena 2"
                                value="14:30"
                                valueLabel="tu turno"
                                detail="Reprogramado por lluvia, antes 13:50"
                            />
                            <Card title="Turnos de hoy" actions={<Badge tone="neutral">Ejemplo</Badge>}>
                                <div className="landing-turnos">
                                    <ul className="landing-turnos__lista">
                                        {TURNOS_DEL_DIA.map((turno) => (
                                            <li key={turno.hora}>
                                                <b>{turno.hora}</b>
                                                <code>{turno.patente}</code>
                                                <Badge tone={turno.tono} dot>
                                                    {turno.estado}
                                                </Badge>
                                            </li>
                                        ))}
                                    </ul>
                                    <div className="landing-turnos__qr">
                                        <QRCodeSVG
                                            value={URL_DEMO_TURNERO}
                                            size={132}
                                            level="M"
                                            marginSize={2}
                                            bgColor="var(--asfalto-0)"
                                            fgColor="var(--asfalto-900)"
                                            title="QR que abre la demo del turnero"
                                        />
                                        <span>Escanealo para abrir la demo del turnero.</span>
                                    </div>
                                </div>
                            </Card>
                        </div>
                    </div>
                </section>

                <section className="landing-seccion landing-roles" id="roles" aria-labelledby="titulo-roles">
                    <div className="landing-container">
                        <div className="landing-encabezado">
                            <h2 id="titulo-roles">Para el chofer, el transporte y el silo</h2>
                            <p>Cada uno entra con su cuenta y ve su parte del mismo viaje.</p>
                        </div>
                        <ul className="landing-roles__lista">
                            {ROLES.map((rol) => (
                                <li key={rol.titulo}>
                                    <span className="landing-roles__icono">
                                        <Icon name={rol.icono} size={28} />
                                    </span>
                                    <h3>{rol.titulo}</h3>
                                    <p className="landing-roles__donde">{rol.donde}</p>
                                    <ul>
                                        {rol.items.map((item) => (
                                            <li key={item}>
                                                <Icon name="check" size={18} color="var(--ruta-600)" />
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className="landing-seccion landing-descarga" id="descarga" aria-labelledby="titulo-descarga">
                    <div className="landing-container">
                        <div className="landing-encabezado">
                            <h2 id="titulo-descarga">La descarga de un camión en el acopio, paso a paso</h2>
                            <p>
                                Mirá qué pasa con un camión de grano desde que llega a la playa hasta que sale vacío.
                            </p>
                        </div>
                    </div>
                    <DescargaSeccion />
                </section>

                <section className="landing-seccion" id="precios" aria-labelledby="titulo-precios">
                    <div className="landing-container">
                        <div className="landing-encabezado">
                            <h2 id="titulo-precios">Precios según los camiones que recibís</h2>
                            <p>Pagás por año, en dólares, según cuántos camiones descargan por día en tu planta.</p>
                        </div>
                        <ul className="landing-planes">
                            {PLANES.map((plan) => (
                                <li key={plan.nombre}>
                                    <Card title={plan.nombre} footer={plan.pie} className="landing-plan">
                                        <p className="landing-plan__camiones">{plan.camiones}</p>
                                        <p className="landing-plan__precio">
                                            {plan.desde ? <span className="landing-plan__desde">Desde</span> : null}
                                            <b>{plan.precio}</b>
                                            <span>por año</span>
                                        </p>
                                    </Card>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className="landing-cierre landing-cartel" id="cierre" aria-labelledby="titulo-cierre">
                    <div className="landing-container landing-cierre__contenido">
                        <h2 id="titulo-cierre">Probá el turnero sin crear una cuenta</h2>
                        <p>Es una demo pública. Mirá qué pasa con el turno cuando un camión se atrasa por lluvia.</p>
                        <AccionesPrincipales />
                    </div>
                </section>
            </main>

            <footer className="landing-footer">
                <div className="landing-container landing-footer__inner">
                    <BrandLockup height={24} inverse />
                    <p>Aleph Hackathon Rosario · Track Logística · Grupo 28_11</p>
                    <nav aria-label="Enlaces del pie">
                        <Link to="/turnero">Turnero</Link>
                        <Link to="/login">Ingresar</Link>
                        <Link to="/sistema">Sistema de diseño</Link>
                    </nav>
                </div>
            </footer>

            <BarraDeViaje tramo={tramo} />
        </div>
    );
}
