import { Link, useNavigate } from "react-router-dom";
import { Badge, BrandLockup, Button, Card, Icon, KmPosts, RoadNotice, RouteSign } from "../../design-system";
import "./LandingPage.css";

const PASOS = [
    {
        icon: "file-check",
        titulo: "Papeles en regla",
        texto: "DNI, licencia, LiNTI, ART, RTO/VTV y CTE se revisan antes de largar. Si algo falta, se ve con palabras, no con dudas."
    },
    {
        icon: "route",
        titulo: "ETA real",
        texto: "La ruta combina OSRM con el tipo de camino de OpenStreetMap y la lluvia de Open-Meteo. El tiempo de llegada explica por qué."
    },
    {
        icon: "qr-code",
        titulo: "Turno y QR",
        texto: "Con la CPE y la llegada estimada, el silo asigna el primer hueco libre. Si llueve y el camión se atrasa, el turno se mueve y el QR se renueva."
    }
];

const ROLES = [
    {
        titulo: "Camionero",
        subtitulo: "En el celular, con una mano",
       items: ["Próximo turno y tiempo de margen", "Estado de cada papel en regla", "Pase QR para la portería"]
    },
    {
        titulo: "Transporte",
        subtitulo: "En la oficina, de un vistazo",
        items: ["Choferes y vehículos por cuenta", "Viajes y documentación cargados", "Novedades de cada viaje"]
    },
    {
        titulo: "Silo",
        subtitulo: "En la playa de descarga",
        items: ["Cupos por dársena y bloque horario", "Reprogramación por lluvia", "Validación rápida del QR"]
    }
];

const DOCUMENTOS = [
    { nombre: "Licencia clase E.1", tono: "success" as const, estado: "En regla" },
    { nombre: "LiNTI del chofer", tono: "warning" as const, estado: "Vence en 5 días" },
    { nombre: "Carta de porte", tono: "success" as const, estado: "CTG activo" }
];

function VistaPrevia() {
    return (
        <div className="landing-preview">
            <div className="landing-preview__bar">
                <BrandLockup height={22} />
                <Badge tone="brand" dot>En viaje</Badge>
            </div>
            <div className="landing-preview__body">
                <RouteSign
                    destination="Acopio La Ribera"
                    distance="146 km"
                    value="14:12"
                    valueLabel="llegada · turno 14:30"
                    detail="Timbúes · Playa 3 · 18 min de margen"
                />
                <KmPosts total={146} posts={[0, 50, 100, 146]} current={56} currentLabel="Km 56" />
                <RoadNotice title="15 km de tierra mojada: +32 min">
                    Un GPS común diría 1 h 52. Sorgo suma la lluvia del tramo final y avisa al silo.
                </RoadNotice>
                <div>
                    {DOCUMENTOS.map((documento) => (
                        <div className="landing-preview__doc" key={documento.nombre}>
                            <span>{documento.nombre}</span>
                            <Badge tone={documento.tono} dot>{documento.estado}</Badge>
                        </div>
                    ))}
                </div>
                <Button fullWidth iconStart="qr-code">Mostrar QR de ingreso</Button>
            </div>
            <p className="landing-preview__note">Datos de ejemplo.</p>
        </div>
    );
}

export function LandingPage() {
    const navigate = useNavigate();

    return (
        <div className="landing">
            <header className="landing-header">
                <div className="landing-header__inner">
                    <Link to="/" aria-label="Sorgo, ir al inicio">
                        <BrandLockup height={26} inverse />
                    </Link>
                    <nav className="landing-header__nav" aria-label="Navegación principal">
                        <a href="#como-funciona">Cómo funciona</a>
                        <a href="#para-quien">Para quién</a>
                        <a href="#demo">Demo</a>
                        <Button size="sm" variant="accent" onClick={() => navigate("/login")}>
                            Ingresar
                        </Button>
                    </nav>
                </div>
            </header>

            <main>
                <section className="landing-hero">
                    <div className="landing-container landing-hero__inner">
                        <div className="landing-hero__copy">
                            <h1>Llegá al acopio a tiempo y con los papeles en regla.</h1>
                            <p>
                                Sorgo junta la ruta real, el estado de la documentación y los cupos del silo en una sola
                                pantalla. Cuando el camino se complica, el turno se ajusta antes de que llegues.
                            </p>
                            <div className="landing-hero__actions">
                                <Button size="lg" iconStart="arrow-right" onClick={() => navigate("/turnero")}>
                                    Ver el turnero
                                </Button>
                                <Button size="lg" variant="secondary" onClick={() => navigate("/login")}>
                                    Ingresar
                                </Button>
                            </div>
                            <p className="landing-note">
                                La demo del turnero es pública: podés asignar CPE, simular lluvia y validar el QR sin sesión.
                            </p>
                        </div>
                        <aside className="landing-hero__preview" aria-label="Vista previa del viaje en el celular">
                            <VistaPrevia />
                        </aside>
                    </div>
                </section>

                <section className="landing-section" id="como-funciona">
                    <div className="landing-container">
                        <h2>Un turno que sigue al camión</h2>
                        <p className="landing-section__lead">
                            Tres datos que hoy viven separados se ordenan en un mismo recorrido: lo que dice la ruta, lo
                            que dice el camino y lo que dispone la playa de descarga.
                        </p>
                        <div className="landing-steps">
                            {PASOS.map((paso) => (
                                <article className="landing-step" key={paso.titulo}>
                                    <span className="landing-step__icon">
                                        <Icon name={paso.icon} size={22} />
                                    </span>
                                    <h3>{paso.titulo}</h3>
                                    <p>{paso.texto}</p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="landing-section landing-section--tint" id="para-quien">
                    <div className="landing-container">
                        <h2>Cada rol ve lo que necesita</h2>
                        <div className="landing-roles">
                            {ROLES.map((rol) => (
                                <Card title={rol.titulo} subtitle={rol.subtitulo} key={rol.titulo}>
                                    <ul className="landing-role__list">
                                        {rol.items.map((item) => (
                                            <li key={item}>
                                                <Icon name="check" size={16} color="var(--ruta-600)" />
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </Card>
                            ))}
                        </div>
                        <div className="landing-demo" id="demo">
                            <div>
                                <h2>Probá el turnero</h2>
                                <p>
                                    Cargá una CPE, mirá cómo cae en el primer hueco libre, simulá una lluvia de 60 minutos
                                    y validá el QR en portería.
                                </p>
                            </div>
                            <Button size="lg" iconStart="calendar" onClick={() => navigate("/turnero")}>
                                Abrir la demo
                            </Button>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="landing-footer">
                <div className="landing-container landing-footer__inner">
                    <BrandLockup height={24} inverse />
                    <p>Aleph Hackathon Rosario · Track Logística · Grupo 28_11</p>
                    <nav aria-label="Enlaces del pie">
                        <Link to="/sistema">Sistema de diseño</Link>
                        <Link to="/login">Ingresar</Link>
                    </nav>
                </div>
            </footer>
        </div>
    );
}
