import { formatCount } from "../../lib/format";
import datos from "./pitchDatos.json";

export type TipoDeDato = "dato" | "dato_referencia" | "estimacion_propia" | "supuesto_a_medir" | "ejemplo_demo" | "supuesto";

export interface Supuesto {
    valor: number;
    tipo: TipoDeDato;
    rango?: number[];
    fuente?: string;
    nota?: string;
}

export type ClaveSupuesto = keyof typeof datos.supuestos;
export type Supuestos = Record<ClaveSupuesto, Supuesto>;

export const SUPUESTOS = datos.supuestos as Supuestos;

const MINUTOS_POR_HORA = 60;

export function horasParadoHoy(s: Supuestos = SUPUESTOS): number {
    const minutosEnGarita = s.garita_verificacion_hoy_min.valor + s.garita_espera_hoy_min.valor;
    return s.espera_playa_hoy_h.valor + minutosEnGarita / MINUTOS_POR_HORA;
}

export function horasParadoConSorgo(s: Supuestos = SUPUESTOS): number {
    return s.espera_playa_puntual_h.valor + s.garita_qr_sorgo_min.valor / MINUTOS_POR_HORA;
}

/** Valor de N horas de camión parado a la tarifa de referencia; sirve también para los contadores intermedios del visor. */
export function costoDeHorasParado(horas: number, s: Supuestos = SUPUESTOS): number {
    return horas * s.valor_hora_parado_ars.valor;
}

export function pesosADolares(pesos: number, s: Supuestos = SUPUESTOS): number {
    return pesos / s.tipo_cambio_ars_usd.valor;
}

export interface ResultadosPitch {
    horasParadoHoy: number;
    horasParadoConSorgo: number;
    ahorroHorasPorCamion: number;
    costoHoyArs: number;
    costoConSorgoArs: number;
    ahorroPorCamionArs: number;
    ahorroPorCamionUsd: number;
    ahorroAnualArs: number;
    ahorroAnualUsd: number;
}

// Sin redondeos intermedios: redondear el ahorro por camión antes de multiplicar por 2 millones corre el anual en un millón.
export function calcularResultados(s: Supuestos = SUPUESTOS): ResultadosPitch {
    const hoy = horasParadoHoy(s);
    const conSorgo = horasParadoConSorgo(s);
    const costoHoyArs = costoDeHorasParado(hoy, s);
    const costoConSorgoArs = costoDeHorasParado(conSorgo, s);
    const ahorroPorCamionArs = costoHoyArs - costoConSorgoArs;
    const ahorroAnualArs = ahorroPorCamionArs * s.camiones_por_anio_gran_rosario.valor;
    return {
        horasParadoHoy: hoy,
        horasParadoConSorgo: conSorgo,
        ahorroHorasPorCamion: hoy - conSorgo,
        costoHoyArs,
        costoConSorgoArs,
        ahorroPorCamionArs,
        ahorroPorCamionUsd: pesosADolares(ahorroPorCamionArs, s),
        ahorroAnualArs,
        ahorroAnualUsd: pesosADolares(ahorroAnualArs, s)
    };
}

export const RESULTADOS = calcularResultados();

export function formatearPesos(pesos: number): string {
    return `$${formatCount(Math.round(pesos))}`;
}

export function formatearHorasYMinutos(horas: number): string {
    const minutosTotales = Math.round(horas * MINUTOS_POR_HORA);
    const enteras = Math.floor(minutosTotales / MINUTOS_POR_HORA);
    const minutos = minutosTotales % MINUTOS_POR_HORA;
    if (minutos === 0) return `${enteras} h`;
    if (enteras === 0) return `${minutos} min`;
    return `${enteras} h ${String(minutos).padStart(2, "0")} min`;
}

export function formatearMillones(valor: number): string {
    return `${formatCount(Math.round(valor / 1e6))} millones`;
}
