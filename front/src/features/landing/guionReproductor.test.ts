import { describe, expect, it } from "vitest";
import { GUION, ahorroDelPaso } from "./guion";
import { crearReductor, estadoInicial, siguienteVelocidad } from "./guionReproductor";
import type { EstadoReproductor } from "./guionReproductor";
import { formatearHorasYMinutos, formatearMillones, formatearPesos, RESULTADOS } from "./pitch";

const pasos = [
    { minimoS: 2, maximoS: 5 },
    { minimoS: 3, maximoS: 6 },
    { minimoS: 1, maximoS: 4 }
];
const reducir = crearReductor(pasos);
const enMarcha = (cambios: Partial<EstadoReproductor> = {}): EstadoReproductor => ({ ...estadoInicial(0, true), ...cambios });

describe("reproductor del guion", () => {
    it("no avanza en pausa", () => {
        const estado = reducir(estadoInicial(0, false), { tipo: "tic", segundos: 10, escenaLista: true });
        expect(estado.indice).toBe(0);
        expect(estado.transcurridoS).toBe(0);
    });

    it("espera el mínimo aunque la escena ya esté lista", () => {
        const estado = reducir(enMarcha(), { tipo: "tic", segundos: 1, escenaLista: true });
        expect(estado.indice).toBe(0);
        expect(reducir(estado, { tipo: "tic", segundos: 1, escenaLista: true }).indice).toBe(1);
    });

    it("avanza al máximo aunque la escena no avise", () => {
        const estado = reducir(enMarcha({ transcurridoS: 4.5 }), { tipo: "tic", segundos: 0.5, escenaLista: false });
        expect(estado).toMatchObject({ indice: 1, transcurridoS: 0, llegada: "avance", version: 1 });
    });

    it("a velocidad 2 el tiempo del paso corre el doble", () => {
        const estado = reducir(enMarcha({ velocidad: 2 }), { tipo: "tic", segundos: 1, escenaLista: false });
        expect(estado.transcurridoS).toBe(2);
    });

    it("en el último paso se detiene y Reproducir vuelve a empezar", () => {
        const final = reducir(enMarcha({ indice: 2 }), { tipo: "tic", segundos: 4, escenaLista: false });
        expect(final).toMatchObject({ indice: 2, reproduciendo: false, terminado: true });
        expect(reducir(final, { tipo: "reproducir" })).toMatchObject({ indice: 0, reproduciendo: true, llegada: "reinicio" });
    });

    it("reiniciar vuelve al paso 1 y lo deja en pausa", () => {
        const estado = reducir(enMarcha({ indice: 2, transcurridoS: 3, velocidad: 2 }), { tipo: "reiniciar" });
        expect(estado).toMatchObject({ indice: 0, reproduciendo: false, transcurridoS: 0, llegada: "reinicio", velocidad: 2 });
    });

    it("saltar a un paso ubica al camión de una y respeta los bordes", () => {
        expect(reducir(enMarcha(), { tipo: "ir", indice: 9 })).toMatchObject({ indice: 2, llegada: "salto" });
        expect(reducir(enMarcha(), { tipo: "anterior" })).toMatchObject({ indice: 0, llegada: "salto", version: 1 });
    });

    it("siguiente viaja si está en marcha y salta si está en pausa", () => {
        expect(reducir(enMarcha(), { tipo: "siguiente" }).llegada).toBe("avance");
        expect(reducir(estadoInicial(0, false), { tipo: "siguiente" }).llegada).toBe("salto");
        expect(reducir(enMarcha({ indice: 2 }), { tipo: "siguiente" }).indice).toBe(2);
    });

    it("pausar frena la escena en el acto y un salto en pausa pide mostrar el cuadro", () => {
        expect(reducir(enMarcha(), { tipo: "pausar" }).cuadroPendiente).toBe(false);
        const enPausa = reducir(enMarcha(), { tipo: "pausar" });
        expect(reducir(enPausa, { tipo: "ir", indice: 2 }).cuadroPendiente).toBe(true);
        expect(reducir(enMarcha(), { tipo: "reiniciar" }).cuadroPendiente).toBe(true);
        expect(reducir(enMarcha(), { tipo: "siguiente" }).cuadroPendiente).toBe(false);
    });

    it("la velocidad da la vuelta 0,5, 1, 2", () => {
        expect([siguienteVelocidad(0.5), siguienteVelocidad(1), siguienteVelocidad(2)]).toEqual([1, 2, 0.5]);
    });
});

describe("cifras del guion", () => {
    it("los totales salen de pitch.ts con el redondeo del guion", () => {
        expect(formatearHorasYMinutos(RESULTADOS.horasParadoHoy)).toBe("7 h 01 min");
        expect(formatearPesos(RESULTADOS.costoHoyArs)).toBe("$63.119");
        expect(formatearPesos(RESULTADOS.ahorroPorCamionArs)).toBe("$26.837");
        expect(formatearMillones(RESULTADOS.ahorroAnualArs)).toBe("53.673 millones");
    });

    it("el ahorro del último paso es el ahorro por camión", () => {
        expect(ahorroDelPaso(GUION[GUION.length - 1])).toBeCloseTo(RESULTADOS.ahorroPorCamionArs);
    });

    it("el ahorro en banda compara la playa de hoy con la de Sorgo", () => {
        const enBanda = GUION.find((paso) => paso.id === "sorgo-banda");
        expect(formatearPesos(ahorroDelPaso(enBanda!) ?? 0)).toBe("$22.489");
    });

    it("cada paso deja tiempo para leer antes de avanzar", () => {
        for (const paso of GUION) expect(paso.minimoS).toBeLessThan(paso.maximoS);
    });
});
