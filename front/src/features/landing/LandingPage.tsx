import { Link, useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Badge, BrandLockup, Button, Card, Icon, RouteSign, Table } from "../../design-system";
import { CostoDeEsperar } from "./CostoDeEsperar";
import { DescargaSeccion } from "./DescargaSeccion";
import { MINUTO_TURNO, MINUTO_TURNO_CORRIDO, hora } from "./EtaEjemplo";
import { EtaRuta } from "./EtaRuta";
import { ListaDeFuentes } from "./ListaDeFuentes";
import {
    ESTADOS,
    IDS_SECCIONES,
    LEGAJO,
    PASOS_PAPELES,
    PASOS_TURNERO,
    PLANES,
    PROBLEMAS,
    ROLES,
    TURNOS_DEL_DIA,
    URL_DEMO_TURNERO
} from "./contenido";
import { useTramoActual } from "./useTramoActual";
import { DESCRIPCION_VISTA_PREVIA, VistaPrevia } from "./VistaPrevia";
import "./LandingPage.css";

const NAVEGACION = [
    { id: "eta", texto: "ETA real" },
    { id: "papeles", texto: "Papeles" },
    { id: "turnero", texto: "Turnero" },
    { id: "precios", texto: "Precios" }
];

type Turno = (typeof TURNOS_DEL_DIA)[number];

const COLUMNAS_TURNOS = [
    { header: "Hora", key: "hora" as const },
    { header: "Patente", key: "patente" as const, mono: true },
    {
        header: "Estado",
        align: "right" as const,
        cell: (turno: Turno) => (
            <Badge tone={turno.tono} dot>
                {turno.estado}
            </Badge>
        )
    }
];

function AccionesPrincipales() {
    const navigate = useNavigate();
    return (
        <div className="landing-acciones">
            <Button size="lg" variant="accent" iconEnd="arrow-right" onClick={() => navigate("/turnero")}>
                Probar el turnero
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
    const idTramo = useTramoActual(IDS_SECCIONES);

    return (
        <div className="landing">
            <header className="landing-header">
                <div className="landing-container landing-header__inner">
                    <Link to="/" aria-label="Sorgo, ir al inicio" className="landing-header__marca">
                        <BrandLockup height={26} inverse />
                    </Link>
                    <nav className="landing-header__nav" aria-label="Secciones">
                        {NAVEGACION.map((item) => (
                            <a
                                key={item.id}
                                href={`#${item.id}`}
                                aria-current={item.id === idTramo ? "location" : undefined}
                            >
                                {item.texto}
                            </a>
                        ))}
                    </nav>
                    <Button
                        variant="secondary"
                        className="landing-header__ingresar"
                        style={{ fontSize: "var(--text-base)" }}
                        onClick={() => navigate("/login")}
                    >
                        Ingresar
                    </Button>
                </div>
                <span className="landing-header__avance" aria-hidden="true" />
            </header>

            <main>
                <section className="landing-hero landing-cartel" id="inicio" aria-labelledby="titulo-inicio">
                    <div className="landing-container landing-hero__grid">
                        <div className="landing-hero__texto">
                            <h1 id="titulo-inicio" className="landing-entra">
                                Llegá al silo a horario y con los papeles en regla.
                            </h1>
                            <p className="landing-hero__bajada landing-entra" data-orden="1">
                                Sorgo calcula a qué hora llegás contando la tierra y la lluvia. Te revisa los papeles con
                                IA y te da el turno con QR. Si te atrasás, el silo te corre el turno.
                            </p>
                            <div className="landing-entra" data-orden="2">
                                <AccionesPrincipales />
                                <p className="landing-hero__nota">
                                    La demo del turnero es abierta y no pide cuenta. Hecho en la Aleph Hackathon Rosario,
                                    track Logística.
                                </p>
                            </div>
                        </div>
                        <div className="landing-hero__app landing-entra" data-orden="2">
                            <p className="landing-oculto">{DESCRIPCION_VISTA_PREVIA}</p>
                            <VistaPrevia />
                        </div>
                    </div>
                </section>

                <section className="landing-seccion landing-problema" id="problema" aria-labelledby="titulo-problema">
                    <Carril />
                    <div className="landing-container landing-problema__grid">
                        <div className="landing-encabezado">
                            <h2 id="titulo-problema">El turno se pierde en el camino</h2>
                            <p>
                                Salís con la carta de porte y la hora del turno. En la ruta te frenan la lluvia, el ripio y la
                                cola en la playa.
                            </p>
                        </div>
                        <ul className="landing-problema__lista">
                            {PROBLEMAS.map((problema) => (
                                <li key={problema.titulo}>
                                    <h3>
                                        <Icon name="triangle-alert" size={28} color="var(--senal-400)" />
                                        {problema.titulo}
                                    </h3>
                                    <p>{problema.texto}</p>
                                    <ListaDeFuentes className="landing-problema__fuentes" fuentes={problema.fuentes} />
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="landing-container">
                        <CostoDeEsperar />
                    </div>
                </section>

                <section className="landing-seccion landing-eta" id="eta" aria-labelledby="titulo-eta">
                    <div className="landing-container landing-eta__grid">
                        <div className="landing-encabezado">
                            <h2 id="titulo-eta">Sabés a qué hora salir para llegar al turno</h2>
                            <p>
                                Un GPS común cuenta todo el camino como asfalto seco. Sorgo le suma la tierra y la lluvia, tramo
                                por tramo. Así queda la cuenta en un viaje de ejemplo.
                            </p>
                            <Badge tone="neutral" className="landing-eta__ejemplo">
                                Ejemplo
                            </Badge>
                        </div>
                        <EtaRuta />
                        <p className="landing-eta__nota">
                            Si el pronóstico trae lluvia, Sorgo te avisa antes de salir. Y el transporte arma cada viaje con IA
                            sobre esta misma cuenta.
                        </p>
                    </div>
                </section>

                <section className="landing-seccion landing-papeles" id="papeles" aria-labelledby="titulo-papeles">
                    <div className="landing-container landing-papeles__grid">
                        <div>
                            <div className="landing-encabezado">
                                <h2 id="titulo-papeles">Los papeles, en regla antes de salir</h2>
                                <p>
                                    Le sacás foto a cada papel. Sorgo lo lee por OCR y la IA lo revisa. Con todo en regla te
                                    habilita el QR de ingreso, y el transporte ve lo mismo desde la oficina.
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
                            className="landing-legajo"
                            title="Legajo del viaje"
                            subtitle={
                                <>
                                    Patente <code>AC 482 KD</code>
                                </>
                            }
                            actions={<Badge tone="neutral">Ejemplo</Badge>}
                            footer="Con todo en regla se habilita el QR de ingreso."
                        >
                            <div className="landing-legajo__grupos">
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
                    <div className="landing-container landing-turnero__grid">
                        <div className="landing-turnero__texto">
                            <div className="landing-encabezado">
                                <h2 id="titulo-turnero">Turnero con QR para el silo</h2>
                                <p>
                                    Con la carta de porte y tu ETA real, el silo sabe quién llega y a qué hora antes de que el
                                    camión entre a la playa.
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
                                <Icon name="scan-face" size={22} />
                                <span>El escaneo de cara en portería es una idea para más adelante. Hoy no está.</span>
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
                                className="landing-turnero__cartel"
                                destination="Acopio · Dársena 2"
                                value={hora(MINUTO_TURNO_CORRIDO)}
                                valueLabel="tu turno"
                                detail={`Lo corrimos por la tierra mojada. Antes era ${hora(MINUTO_TURNO)}.`}
                            />
                            <Card title="Turnos de hoy · Dársena 2" actions={<Badge tone="neutral">Ejemplo</Badge>} padded={false}>
                                <div className="landing-turnos">
                                    <Table dense columns={COLUMNAS_TURNOS} rows={TURNOS_DEL_DIA} rowKey={(turno) => turno.hora} />
                                    <div className="landing-turnos__qr">
                                        <QRCodeSVG
                                            value={URL_DEMO_TURNERO}
                                            size={120}
                                            level="M"
                                            marginSize={2}
                                            bgColor="var(--asfalto-0)"
                                            fgColor="var(--asfalto-900)"
                                            title="QR que abre la demo del turnero"
                                        />
                                        <span>Escanealo con el celular y abrís la demo.</span>
                                    </div>
                                </div>
                            </Card>
                        </div>
                    </div>
                </section>

                <section className="landing-seccion landing-roles" id="roles" aria-labelledby="titulo-roles">
                    <div className="landing-container">
                        <div className="landing-encabezado landing-roles__encabezado">
                            <h2 id="titulo-roles">Cada uno ve su parte del viaje</h2>
                            <p>El camionero, el transporte y el silo entran con su cuenta al mismo viaje.</p>
                        </div>
                        <ul className="landing-roles__lista">
                            {ROLES.map((rol) => (
                                <li key={rol.titulo}>
                                    <div className="landing-roles__quien">
                                        <span className="landing-roles__icono">
                                            <Icon name={rol.icono} size={30} />
                                        </span>
                                        <div>
                                            <h3>{rol.titulo}</h3>
                                            <p>{rol.donde}</p>
                                        </div>
                                    </div>
                                    <ul className="landing-roles__tareas">
                                        {rol.items.map((item) => (
                                            <li key={item}>
                                                <Icon name="check" size={20} color="var(--ruta-600)" />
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
                            <h2 id="titulo-descarga">El mismo camión, hoy y con Sorgo</h2>
                            <p>
                                Primero ves cómo descarga hoy: fila en la playa y papeles a mano en portería. Después, el
                                mismo viaje con el ETA real y el QR.
                            </p>
                        </div>
                    </div>
                    <DescargaSeccion />
                </section>

                <section className="landing-seccion landing-precios" id="precios" aria-labelledby="titulo-precios">
                    <div className="landing-container">
                        <div className="landing-encabezado landing-precios__encabezado">
                            <h2 id="titulo-precios">Pagás según los camiones que recibís</h2>
                            <p>Precio por año, en dólares. Contá cuántos camiones descargan por día en tu planta.</p>
                        </div>
                        <ul className="landing-tarifas">
                            {PLANES.map((plan) => (
                                <li key={plan.nombre}>
                                    <h3>{plan.nombre}</h3>
                                    <p className="landing-tarifas__camiones">{plan.camiones}</p>
                                    <p className="landing-tarifas__precio">
                                        {plan.desde ? <span className="landing-tarifas__desde">Desde</span> : null}
                                        <b>{plan.precio}</b>
                                        <span>por año</span>
                                    </p>
                                    <p className="landing-tarifas__pie">{plan.pie}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className="landing-cierre landing-cartel" id="cierre" aria-labelledby="titulo-cierre">
                    <div className="landing-container landing-cierre__contenido">
                        <h2 id="titulo-cierre">Probá el turnero sin crear cuenta</h2>
                        <p>Cargá una carta de porte, simulá que llueve y mirá cómo se corre el turno.</p>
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
        </div>
    );
}
