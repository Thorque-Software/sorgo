import { formatCount } from "../../lib/format";
import { ListaDeFuentes } from "./ListaDeFuentes";
import { RESULTADOS, SUPUESTOS, formatearHorasYMinutos, formatearMillones, formatearPesos } from "./pitch";

const horasDeMinutos = (minutos: number) => minutos / 60;

const LETREROS = [
    {
        tono: "hoy",
        titulo: "Hoy",
        horas: RESULTADOS.horasParadoHoy,
        costo: RESULTADOS.costoHoyArs,
        tramos: [
            {
                que: "Espera en la playa",
                cuanto: formatearHorasYMinutos(SUPUESTOS.espera_playa_hoy_h.valor),
                origen: "Según el Gobierno nacional, de 6 a 7 h"
            },
            {
                que: "Portería: fila y papeles a mano",
                cuanto: formatearHorasYMinutos(
                    horasDeMinutos(SUPUESTOS.garita_verificacion_hoy_min.valor + SUPUESTOS.garita_espera_hoy_min.valor)
                ),
                origen: "Estimación propia"
            }
        ]
    },
    {
        tono: "sorgo",
        titulo: "Con Sorgo",
        horas: RESULTADOS.horasParadoConSorgo,
        costo: RESULTADOS.costoConSorgoArs,
        tramos: [
            {
                que: "Espera en la playa, llegando a horario",
                cuanto: formatearHorasYMinutos(SUPUESTOS.espera_playa_puntual_h.valor),
                origen: "Según Cargill"
            },
            {
                que: "Portería con QR",
                cuanto: formatearHorasYMinutos(horasDeMinutos(SUPUESTOS.garita_qr_sorgo_min.valor)),
                origen: "Supuesto a medir en el piloto"
            }
        ]
    }
] as const;

const FUENTES = [
    { nombre: "Gobierno nacional", href: SUPUESTOS.espera_playa_hoy_h.fuente },
    { nombre: "La Nación, con Cargill", href: SUPUESTOS.espera_playa_puntual_h.fuente },
    { nombre: "Tarifa FETRA, enero 2026", href: SUPUESTOS.valor_hora_parado_ars.fuente },
    { nombre: "Agrofy", href: SUPUESTOS.camiones_por_anio_gran_rosario.fuente },
    { nombre: "Dólar BNA, 18/11/2026", href: SUPUESTOS.tipo_cambio_ars_usd.fuente }
].filter((fuente): fuente is { nombre: string; href: string } => fuente.href !== undefined);

const VALOR_HORA = `$${formatCount(SUPUESTOS.valor_hora_parado_ars.valor)}`;
const CAMIONES_POR_ANIO = formatearMillones(SUPUESTOS.camiones_por_anio_gran_rosario.valor);
const dolares = (valor: number) => `USD ${formatCount(Math.round(valor))}`;

export function CostoDeEsperar() {
    return (
        <div className="landing-costo">
            <div className="landing-costo__encabezado">
                <h3 id="titulo-costo">Lo que pierde un camión esperando para descargar</h3>
                <p>
                    Un viaje al Gran Rosario, contado en horas de camión parado. Cada hora vale {VALOR_HORA} a valor de
                    referencia.
                </p>
            </div>
            <div className="landing-costo__letreros">
                {LETREROS.map((letrero) => (
                    <section key={letrero.tono} className={`landing-letrero landing-letrero--${letrero.tono}`} aria-label={letrero.titulo}>
                        <p className="landing-letrero__titulo">{letrero.titulo}</p>
                        <p className="landing-letrero__total">
                            <b>{formatearHorasYMinutos(letrero.horas)}</b>
                            <span>parado por viaje</span>
                        </p>
                        <dl className="landing-letrero__tramos">
                            {letrero.tramos.map((tramo) => (
                                <div key={tramo.que}>
                                    <dt>
                                        {tramo.que}
                                        <small>{tramo.origen}</small>
                                    </dt>
                                    <dd>{tramo.cuanto}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className="landing-letrero__costo">
                            <b>{formatearPesos(letrero.costo)}</b>
                            <span>por viaje, a valor de referencia</span>
                        </p>
                    </section>
                ))}
            </div>
            <section className="landing-letrero landing-letrero--ahorro" aria-label="Ahorro estimado">
                <p className="landing-letrero__titulo">Ahorro estimado</p>
                <dl className="landing-letrero__tramos">
                    <div>
                        <dt>
                            Por viaje
                            <small>
                                {formatearHorasYMinutos(RESULTADOS.ahorroHorasPorCamion)} menos parado, {dolares(RESULTADOS.ahorroPorCamionUsd)}
                            </small>
                        </dt>
                        <dd>{formatearPesos(RESULTADOS.ahorroPorCamionArs)}</dd>
                    </div>
                    <div>
                        <dt>
                            Por año
                            <small>
                                Con los {CAMIONES_POR_ANIO} de camiones que llegan al Gran Rosario, USD{" "}
                                {formatearMillones(RESULTADOS.ahorroAnualUsd)}
                            </small>
                        </dt>
                        <dd>${formatearMillones(RESULTADOS.ahorroAnualArs)}</dd>
                    </div>
                </dl>
                <p className="landing-letrero__nota">Estimación propia con los valores de los dos carteles.</p>
            </section>
            <div className="landing-costo__notas">
                <p>
                    Las 6 a 7 h y las 4 h son declaraciones públicas de cuando arrancó el sistema STOP, en 2018 y 2019. FETRA
                    cobra la estadía después de 24 h del primer turno: acá la usamos sólo como valor de una hora de camión
                    parado, no es lo que se paga hoy. Los minutos de portería son estimaciones nuestras.
                </p>
                <ListaDeFuentes className="landing-problema__fuentes" fuentes={FUENTES} />
            </div>
        </div>
    );
}
