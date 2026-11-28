import { formatCount } from "../../lib/format";
import type { EscenaGuion, PasoDescarga } from "../turnero/escena3d/tipos";
import {
    RESULTADOS,
    SUPUESTOS,
    costoDeHorasParado,
    formatearHorasYMinutos,
    formatearMillones,
    formatearPesos,
    horasParadoConSorgo,
    horasParadoHoy
} from "./pitch";
import type { ClaveSupuesto, TipoDeDato } from "./pitch";
import { ATRASO_MIN, KM_TIERRA, MINUTO_LLEGADA_REAL, MINUTO_TURNO, hora } from "./EtaEjemplo";

export type ActoGuion = "intro" | "hoy" | "sorgo" | "resultado";

export type FiguraGuion = {
    valor: string;
    etiqueta: string;
    /** A quién se le atribuye la cifra o qué tipo de dato es, como pide el guion del pitch. */
    origen: string;
};

export type PasoGuion = {
    id: string;
    acto: ActoGuion;
    titulo: string;
    texto: string;
    figuras: readonly FiguraGuion[];
    escena: EscenaGuion;
    /** Lo que marca el contador de horas paradas al llegar a este paso. */
    horasParado: number;
    /** Horas de hoy contra las que se mide el ahorro; null oculta el contador de ahorro. */
    horasHoyComparadas: number | null;
    /** Segundos a velocidad 1: antes del mínimo no avanza aunque la escena termine; al máximo avanza igual. */
    minimoS: number;
    maximoS: number;
};

// El grano y los papeles son del ejemplo de la demo, como el viaje de EtaEjemplo: no salen de pitchDatos.json.
const GRANO_EJEMPLO = "soja";
const PAPELES_EN_GARITA = ["DNI", "licencia", "cédulas", "seguro", "VTV", "carta de porte", "cupo"];
const KM_ANILLO_STOP = 30;
// Camiones esperando en la playa: sólo cambian cuántos se ven en la escena, no entran en ninguna cuenta.
const COLA_HOY = 9;
const COLA_CON_SORGO = 2;

/** Fuente del STOP 5.0, que no está entre los supuestos del pitch porque no entra en ninguna cuenta. */
export const FUENTE_STOP_5 = {
    que: "STOP 5.0: a la quinta infracción no se pueden emitir más cartas de porte",
    fuente: "Bichos de Campo",
    href: "https://bichosdecampo.com/?p=276889"
};

export const NOMBRE_TIPO: Record<TipoDeDato, string> = {
    dato: "Dato",
    dato_referencia: "Dato de referencia",
    estimacion_propia: "Estimación propia",
    supuesto_a_medir: "Supuesto a medir en el piloto",
    ejemplo_demo: "Ejemplo de la demo",
    supuesto: "Supuesto"
};

/** "segun" es cómo se nombra la fuente al atribuirle una cifra en el cartel. */
export const DETALLE_SUPUESTO: Record<ClaveSupuesto, { que: string; fuente: string; segun?: string }> = {
    valor_hora_parado_ars: { que: "Hora de camión parado (estadía)", fuente: "Tarifa FETRA, enero 2026", segun: "la tarifa FETRA" },
    espera_playa_hoy_h: { que: "Espera en la playa con turnos", fuente: "Gobierno nacional", segun: "el Gobierno nacional" },
    espera_playa_puntual_h: { que: "Espera llegando a horario", fuente: "Cargill, en La Nación", segun: "Cargill" },
    garita_verificacion_hoy_min: { que: "Revisión de papeles en la garita, hoy", fuente: "Análisis del equipo" },
    garita_espera_hoy_min: { que: "Fila en la garita, hoy", fuente: "Análisis del equipo" },
    garita_qr_sorgo_min: { que: "Ingreso con QR", fuente: "Equipo de Sorgo" },
    atraso_tierra_mojada_min: { que: "Atraso por tierra mojada", fuente: "Ejemplo del proyecto" },
    camiones_por_anio_gran_rosario: { que: "Camiones con granos por año al Gran Rosario", fuente: "Agrofy" },
    tipo_cambio_ars_usd: { que: "Dólar oficial BNA, 18/11/2026", fuente: "Conclusión" },
    toneladas_por_camion: { que: "Carga por camión", fuente: "Equipo de Sorgo" }
};

const UNIDAD_SUPUESTO: Record<ClaveSupuesto, string> = {
    valor_hora_parado_ars: "por hora",
    espera_playa_hoy_h: "h",
    espera_playa_puntual_h: "h",
    garita_verificacion_hoy_min: "min",
    garita_espera_hoy_min: "min",
    garita_qr_sorgo_min: "min",
    atraso_tierra_mojada_min: "min",
    camiones_por_anio_gran_rosario: "camiones",
    tipo_cambio_ars_usd: "pesos por dólar",
    toneladas_por_camion: "t"
};

const numero = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });

function rangoDe(clave: ClaveSupuesto): string {
    const { rango, valor } = SUPUESTOS[clave];
    return rango ? `${numero.format(rango[0])} a ${numero.format(rango[1])}` : numero.format(valor);
}

/** "8 a 20 min (se usa 14)", "$8.995,54 por hora": el valor que entra en la cuenta, con su rango si lo tiene. */
export function valorDeSupuesto(clave: ClaveSupuesto): string {
    const { rango, valor } = SUPUESTOS[clave];
    const unidad = UNIDAD_SUPUESTO[clave];
    const base = clave === "valor_hora_parado_ars" ? `$${numero.format(valor)}` : numero.format(valor);
    if (!rango) return `${base} ${unidad}`;
    return `${rangoDe(clave)} ${unidad} (se usa ${numero.format(valor)})`;
}

export function origenDe(clave: ClaveSupuesto): string {
    const { tipo } = SUPUESTOS[clave];
    const atribuible = tipo === "dato" || tipo === "dato_referencia";
    const { fuente, segun } = DETALLE_SUPUESTO[clave];
    return atribuible ? `Según ${segun ?? fuente}` : NOMBRE_TIPO[tipo];
}

const ORIGEN_CUENTA = "Estimación propia, a tarifa de referencia";

const TURNO = hora(MINUTO_TURNO);
const LLEGADA_REAL = hora(MINUTO_LLEGADA_REAL);
const HORAS_HOY = horasParadoHoy();
const HORAS_SORGO = horasParadoConSorgo();
const MILLONES_DE_CAMIONES = formatearMillones(SUPUESTOS.camiones_por_anio_gran_rosario.valor);
const HORA_PARADO_REDONDA = formatearPesos(Math.ceil(SUPUESTOS.valor_hora_parado_ars.valor / 1000) * 1000);
const dolares = (valor: number) => `USD ${formatCount(Math.round(valor))}`;

const MUNDO_HOY = { lluvia: false, lineaEta: false, cola: COLA_HOY, anillo: "rojo", ingreso: "cerrado", descarga: false } as const;
const MUNDO_SORGO = { ...MUNDO_HOY, cola: COLA_CON_SORGO, anillo: "verde" } as const;

export const GUION: readonly PasoGuion[] = [
    {
        id: "intro",
        acto: "intro",
        titulo: `Un camión entre casi ${MILLONES_DE_CAMIONES}`,
        texto: "Seguís a uno solo, del campo hasta la descarga en el Gran Rosario.",
        figuras: [
            {
                valor: formatCount(SUPUESTOS.camiones_por_anio_gran_rosario.valor),
                etiqueta: "camiones con granos por año en el cordón portuario",
                origen: origenDe("camiones_por_anio_gran_rosario")
            }
        ],
        escena: { ...MUNDO_HOY, vista: "aerea", camionEn: "campo", duracion: 0 },
        horasParado: 0,
        horasHoyComparadas: null,
        minimoS: 8,
        maximoS: 14
    },
    {
        id: "hoy-campo",
        acto: "hoy",
        titulo: "El GPS dice que llega justo al turno",
        texto: `Lleva ${SUPUESTOS.toneladas_por_camion.valor} toneladas de ${GRANO_EJEMPLO} y turno en planta a las ${TURNO}. El GPS no sabe cómo está el camino.`,
        figuras: [{ valor: TURNO, etiqueta: "llegada según el GPS, sin suelo ni lluvia", origen: NOMBRE_TIPO.ejemplo_demo }],
        escena: { ...MUNDO_HOY, vista: "campo", camionEn: "campo", duracion: 0 },
        horasParado: 0,
        horasHoyComparadas: null,
        minimoS: 8,
        maximoS: 14
    },
    {
        id: "hoy-tierra",
        acto: "hoy",
        titulo: `Llovió ayer y hay ${KM_TIERRA} km de barro`,
        texto: `Llega a las ${LLEGADA_REAL} y pierde el turno. Con STOP 5.0, llegar fuera de banda es infracción, y a la quinta ya no puede emitir cartas de porte.`,
        figuras: [{ valor: `+${ATRASO_MIN} min`, etiqueta: "de atraso que el GPS no vio", origen: origenDe("atraso_tierra_mojada_min") }],
        escena: { ...MUNDO_HOY, vista: "seguir", camionEn: "tierra", duracion: 9, lluvia: true },
        horasParado: 0,
        horasHoyComparadas: null,
        minimoS: 11,
        maximoS: 20
    },
    {
        id: "hoy-playa",
        acto: "hoy",
        titulo: "Horas en la fila de la playa",
        texto: `Entra último a la fila. Cada hora de camión parado vale casi ${HORA_PARADO_REDONDA} a tarifa de referencia.`,
        figuras: [
            {
                valor: `${rangoDe("espera_playa_hoy_h")} h`,
                etiqueta: "de espera promedio con turnos",
                origen: origenDe("espera_playa_hoy_h")
            }
        ],
        escena: { ...MUNDO_HOY, vista: "playa", camionEn: "playa", duracion: 8 },
        horasParado: SUPUESTOS.espera_playa_hoy_h.valor,
        horasHoyComparadas: null,
        minimoS: 10,
        maximoS: 20
    },
    {
        id: "hoy-garita",
        acto: "hoy",
        titulo: `${PAPELES_EN_GARITA.length} papeles revisados a mano`,
        texto: `${new Intl.ListFormat("es", { type: "conjunction" }).format(PAPELES_EN_GARITA).replace(/^./, (letra) => letra.toUpperCase())}. Si un dato de la carta de porte no coincide, se frena todo.`,
        figuras: [
            {
                valor: `${rangoDe("garita_verificacion_hoy_min")} min`,
                etiqueta: `por camión, más ${rangoDe("garita_espera_hoy_min")} min de fila en la garita`,
                origen: origenDe("garita_verificacion_hoy_min")
            }
        ],
        escena: { ...MUNDO_HOY, vista: "ingreso", camionEn: "ingreso", duracion: 5, ingreso: "manual" },
        horasParado: HORAS_HOY,
        horasHoyComparadas: null,
        minimoS: 9,
        maximoS: 16
    },
    {
        id: "hoy-total",
        acto: "hoy",
        // Espacios duros: "7 h 01 min" partido en dos renglones se lee como dos números.
        titulo: `Un solo viaje, ${formatearHorasYMinutos(HORAS_HOY).replaceAll(" ", "\u00a0")} parado`,
        texto: "Sumamos la playa y la garita, y valuamos cada hora a la tarifa de estadía de FETRA.",
        figuras: [{ valor: formatearPesos(RESULTADOS.costoHoyArs), etiqueta: "de tiempo parado en un viaje", origen: ORIGEN_CUENTA }],
        escena: { ...MUNDO_HOY, vista: "aerea", camionEn: "ingreso", duracion: 0, ingreso: "manual" },
        horasParado: HORAS_HOY,
        horasHoyComparadas: null,
        minimoS: 7,
        maximoS: 11
    },
    {
        id: "sorgo-gancho",
        acto: "sorgo",
        titulo: "Ahora, con Sorgo",
        texto: "El mismo camión, el mismo día. Con ETA real, un turno que se adapta al camino y el legajo validado antes de salir.",
        figuras: [],
        escena: { ...MUNDO_SORGO, vista: "aerea", camionEn: "campo", duracion: 0 },
        horasParado: 0,
        horasHoyComparadas: 0,
        minimoS: 6,
        maximoS: 10
    },
    {
        id: "sorgo-eta",
        acto: "sorgo",
        titulo: `Sorgo ya sabe que tarda ${ATRASO_MIN} minutos más`,
        texto: "Cruza la ruta de OSRM con el suelo de OpenStreetMap y la lluvia de Open-Meteo. Le avisa a qué hora salir o le reprograma el turno.",
        figuras: [{ valor: LLEGADA_REAL, etiqueta: "llegada con ETA real, avisada antes de salir", origen: NOMBRE_TIPO.ejemplo_demo }],
        escena: { ...MUNDO_SORGO, vista: "seguir", camionEn: "tierra", duracion: 6, lluvia: true, lineaEta: true },
        horasParado: 0,
        horasHoyComparadas: 0,
        minimoS: 9,
        maximoS: 16
    },
    {
        id: "sorgo-banda",
        acto: "sorgo",
        titulo: "Llega dentro de su banda",
        texto: `Pasa el anillo de ${KM_ANILLO_STOP} km sin infracción. Llegando a horario, la espera en la playa baja.`,
        figuras: [
            {
                valor: `${rangoDe("espera_playa_puntual_h")} h`,
                etiqueta: "de espera en la playa, llegando a horario",
                origen: origenDe("espera_playa_puntual_h")
            }
        ],
        escena: { ...MUNDO_SORGO, vista: "anillo", camionEn: "anillo", duracion: 4 },
        horasParado: SUPUESTOS.espera_playa_puntual_h.valor,
        horasHoyComparadas: SUPUESTOS.espera_playa_hoy_h.valor,
        minimoS: 8,
        maximoS: 12
    },
    {
        id: "sorgo-qr",
        acto: "sorgo",
        titulo: "Escanea el QR y entra",
        texto: "Sorgo validó el legajo antes de que saliera. En la puerta sólo se atienden las excepciones.",
        figuras: [
            {
                valor: `${rangoDe("garita_qr_sorgo_min")} min`,
                etiqueta: "por camión en la garita",
                origen: origenDe("garita_qr_sorgo_min")
            }
        ],
        escena: { ...MUNDO_SORGO, vista: "ingreso", camionEn: "ingreso", duracion: 4.5, ingreso: "qr" },
        horasParado: HORAS_SORGO,
        horasHoyComparadas: HORAS_HOY,
        minimoS: 8,
        maximoS: 13
    },
    {
        id: "sorgo-descarga",
        acto: "sorgo",
        titulo: "Directo a la tolva",
        texto: "Sin papeles en la puerta, pasa por el calado y la balanza, descarga y sale por la tara.",
        figuras: [
            {
                valor: formatearHorasYMinutos(HORAS_SORGO),
                etiqueta: `parado en total. Hoy fueron ${formatearHorasYMinutos(HORAS_HOY)}`,
                origen: NOMBRE_TIPO.estimacion_propia
            }
        ],
        escena: { ...MUNDO_SORGO, vista: "seguir", camionEn: "salida", duracion: 30, ingreso: "qr", descarga: true },
        horasParado: HORAS_SORGO,
        horasHoyComparadas: HORAS_HOY,
        minimoS: 12,
        maximoS: 50
    },
    {
        id: "resultado",
        acto: "resultado",
        titulo: `Unas ${Math.round(RESULTADOS.ahorroHorasPorCamion)} horas menos por viaje`,
        texto: `Comparamos el mismo viaje hoy y con Sorgo, a tarifa de referencia, y lo multiplicamos por los casi ${MILLONES_DE_CAMIONES} de camiones del año.`,
        figuras: [
            {
                valor: formatearPesos(RESULTADOS.ahorroPorCamionArs),
                etiqueta: `por viaje, unos ${dolares(RESULTADOS.ahorroPorCamionUsd)}`,
                origen: ORIGEN_CUENTA
            },
            {
                valor: `$${formatearMillones(RESULTADOS.ahorroAnualArs)}`,
                etiqueta: `por año en el Gran Rosario, unos USD ${formatearMillones(RESULTADOS.ahorroAnualUsd)}`,
                origen: ORIGEN_CUENTA
            }
        ],
        escena: { ...MUNDO_SORGO, vista: "aerea", camionEn: "salida", duracion: 0, ingreso: "qr" },
        horasParado: HORAS_SORGO,
        horasHoyComparadas: HORAS_HOY,
        minimoS: 20,
        maximoS: 24
    }
];

export const NOMBRE_ACTO: Record<ActoGuion, string> = {
    intro: "El viaje",
    hoy: "Hoy",
    sorgo: "Con Sorgo",
    resultado: "Resultado"
};

/** La barra agrupa los doce pasos en dos actos: la presentación abre Hoy y el resultado cierra Con Sorgo. */
export const ACTOS_DE_LA_BARRA = [
    { nombre: "Hoy", pasos: GUION.flatMap((paso, indice) => (paso.acto === "intro" || paso.acto === "hoy" ? [indice] : [])) },
    { nombre: "Con Sorgo", pasos: GUION.flatMap((paso, indice) => (paso.acto === "sorgo" || paso.acto === "resultado" ? [indice] : [])) }
];

/** Lo que pasa en cada estación de la planta, para el paso de la descarga. */
export const ESTACIONES: Record<PasoDescarga, { nombre: string; texto: string }> = {
    ruta: { nombre: "Llegada", texto: "Pasa de largo la playa: con turno no hace fila." },
    ingreso: { nombre: "Ingreso con QR", texto: "El lector valida el turno y levanta la barrera." },
    calado: { nombre: "Calado", texto: "El calador saca muestras para medir humedad y calidad." },
    balanza: { nombre: "Balanza", texto: "Sube cargado. Ese número es el peso bruto." },
    volcadora: { nombre: "Plataforma volcadora", texto: "La plataforma inclina el camión y el grano cae a la fosa." },
    tara: { nombre: "Tara", texto: "Vuelve vacío a la balanza. Bruto menos tara da los kilos descargados." },
    salida: { nombre: "Salida", texto: "Retira el ticket y vuelve a la ruta." }
};

export function ahorroDelPaso(paso: PasoGuion): number | null {
    if (paso.horasHoyComparadas === null) return null;
    return costoDeHorasParado(paso.horasHoyComparadas) - costoDeHorasParado(paso.horasParado);
}
