import { describe, expect, it } from "vitest";
import datos from "./pitchDatos.json";
import {
    RESULTADOS,
    costoDeHorasParado,
    formatearHorasYMinutos,
    formatearMillones,
    formatearPesos
} from "./pitch";

const esperado = datos.resultados;
const aLaUnidad = Math.round;
const alMillon = (valor: number) => Math.round(valor / 1e6) * 1e6;

describe("pitch: resultados derivados de los supuestos", () => {
    it("las horas coinciden con el JSON a 4 decimales", () => {
        expect(RESULTADOS.horasParadoHoy).toBeCloseTo(esperado.horas_parado_hoy, 4);
        expect(RESULTADOS.horasParadoConSorgo).toBeCloseTo(esperado.horas_parado_sorgo, 4);
        expect(RESULTADOS.ahorroHorasPorCamion).toBeCloseTo(esperado.ahorro_horas_por_camion, 4);
    });

    it("los montos por camión coinciden a la unidad", () => {
        expect(aLaUnidad(RESULTADOS.costoHoyArs)).toBe(esperado.costo_hoy_ars);
        expect(aLaUnidad(RESULTADOS.costoConSorgoArs)).toBe(esperado.costo_sorgo_ars);
        expect(aLaUnidad(RESULTADOS.ahorroPorCamionArs)).toBe(esperado.ahorro_por_camion_ars);
        expect(aLaUnidad(RESULTADOS.ahorroPorCamionUsd)).toBe(esperado.ahorro_por_camion_usd);
    });

    it("los montos anuales coinciden al millón", () => {
        expect(alMillon(RESULTADOS.ahorroAnualArs)).toBe(esperado.ahorro_anual_ars);
        expect(alMillon(RESULTADOS.ahorroAnualUsd)).toBe(esperado.ahorro_anual_usd);
    });

    it("los contadores intermedios del visor salen del mismo valor hora", () => {
        expect(aLaUnidad(costoDeHorasParado(6.5))).toBe(58471);
        expect(aLaUnidad(costoDeHorasParado(4))).toBe(35982);
    });
});

describe("pitch: formatos es-AR", () => {
    it("formatea pesos, horas y millones", () => {
        expect(formatearPesos(RESULTADOS.costoHoyArs)).toBe("$63.119");
        expect(formatearHorasYMinutos(RESULTADOS.horasParadoHoy)).toBe("7 h 01 min");
        expect(formatearHorasYMinutos(RESULTADOS.horasParadoConSorgo)).toBe("4 h 02 min");
        expect(formatearHorasYMinutos(4)).toBe("4 h");
        expect(formatearHorasYMinutos(0.5)).toBe("30 min");
        expect(formatearMillones(RESULTADOS.ahorroAnualArs)).toBe("53.673 millones");
    });
});
