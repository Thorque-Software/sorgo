import { describe, expect, it } from "vitest";
import { crearDisposicion, EQUIPO, LARGO_EQUIPO } from "./disposicion";
import {
    CARRIL_PLAYA,
    COLA_INICIAL,
    crearGuion,
    crearRutasGuion,
    DURACION_MANUAL,
    ESCENA_INICIAL,
    frenteEnCola,
    LUGARES_COLA,
    lugaresDeLaFila,
    PASO_COLA,
    planificarEscena,
    reiniciarGuion,
    avanzarGuion,
    sEnCola,
    tiempoDeViaje
} from "./guion";
import type { Guion } from "./guion";
import { muestrearTrazado, poseEquipo } from "./recorrido";
import type { Pose, PoseEquipo } from "./recorrido";
import type { EscenaGuion, LugarGuion } from "./tipos";

const DT = 1 / 30;
const ORDEN: LugarGuion[] = ["campo", "tierra", "anillo", "playa", "ruta", "ingreso", "calado", "balanza", "volcadora", "tara", "salida"];

function escena(cambios: Partial<EscenaGuion>): EscenaGuion {
    return { ...ESCENA_INICIAL, ingreso: "qr", duracion: 6, ...cambios };
}

/** Avanza hasta que la escena queda lista; devuelve los segundos o Infinity si no llega. */
function hastaLista(guion: Guion, maximo = 240): number {
    let tiempo = 0;
    while (tiempo < maximo) {
        avanzarGuion(guion, DT);
        tiempo += DT;
        if (guion.lista) return tiempo;
    }
    return Infinity;
}

const pose: Pose = { x: 0, z: 0, rumbo: 0 };

describe("guion del pitch", () => {
    it("lleva al protagonista a cada lugar en orden y queda listo en cada uno", () => {
        const guion = crearGuion();
        let anterior = -Infinity;
        let rutaAnterior = guion.ruta;
        for (const lugar of ORDEN) {
            planificarEscena(guion, escena({ camionEn: lugar, cola: 3 }));
            expect(hastaLista(guion), lugar).toBeLessThan(120);
            const camion = guion.protagonista;
            if (guion.ruta === rutaAnterior) expect(camion.s, lugar).toBeGreaterThanOrEqual(anterior - 1e-6);
            anterior = camion.s;
            rutaAnterior = guion.ruta;
            const estacion = guion.ruta.estaciones.findIndex((candidata) => candidata.clave === lugar);
            if (estacion >= 0) {
                expect(camion.enEstacion, lugar).toBe(true);
                expect(camion.indice, lugar).toBe(estacion);
            }
            if (lugar === "playa") {
                muestrearTrazado(guion.ruta.trazado, camion.s, pose);
                const esperado = frenteEnCola(3);
                expect(Math.hypot(pose.x - esperado.x, pose.z - esperado.z)).toBeLessThan(0.01);
            }
        }
    });

    it("entra último a la fila y, para seguir, sale primero en un corte", () => {
        const guion = crearGuion();
        planificarEscena(guion, escena({ camionEn: "playa", cola: 5 }));
        hastaLista(guion);
        expect(guion.lugarEnCola).toBe(5);
        const cortes = guion.cortes;
        planificarEscena(guion, escena({ camionEn: "ingreso", cola: 5, ingreso: "manual" }));
        expect(guion.corte?.s ?? -Infinity).toBeGreaterThanOrEqual(sEnCola(guion.rutas.playa, -1) - 1e-6);
        hastaLista(guion);
        expect(guion.cortes).toBeGreaterThan(cortes);
        expect(guion.lugarEnCola).toBe(-1);
        expect(guion.protagonista.enEstacion).toBe(true);
    });

    it("no está lista hasta que termina la acción del cuadro", () => {
        const guion = crearGuion();
        planificarEscena(guion, escena({ camionEn: "ingreso", ingreso: "manual", duracion: 0 }));
        expect(guion.lista).toBe(false);
        let tiempo = 0;
        let llegoAntes = false;
        while (!guion.lista && tiempo < 60) {
            avanzarGuion(guion, DT);
            tiempo += DT;
            if (guion.fase === "nada" && guion.protagonista.enEstacion && !guion.lista) llegoAntes = true;
        }
        expect(llegoAntes).toBe(true);
        expect(guion.protagonista.t).toBeGreaterThanOrEqual(DURACION_MANUAL);
    });

    it("con descarga queda lista recién después de pasar la tara, y nunca sale del trazado", () => {
        const guion = crearGuion();
        planificarEscena(guion, escena({ camionEn: "ingreso", duracion: 0 }));
        hastaLista(guion);
        planificarEscena(guion, escena({ camionEn: "ingreso", descarga: true, duracion: 4 }));
        const tara = guion.ruta.estaciones.findIndex((estacion) => estacion.clave === "tara");
        let listaAntesDeLaTara = false;
        let tiempo = 0;
        while (!guion.lista && tiempo < 200) {
            avanzarGuion(guion, DT);
            tiempo += DT;
            if (guion.lista && guion.protagonista.indice <= tara && !guion.protagonista.enEstacion) listaAntesDeLaTara = true;
        }
        expect(guion.lista).toBe(true);
        expect(listaAntesDeLaTara).toBe(false);
        expect(guion.protagonista.indice).toBeGreaterThan(tara);
        expect(guion.protagonista.carga).toBe(0);
        for (let i = 0; i < 300; i += 1) avanzarGuion(guion, DT);
        expect(guion.recorrido.camiones).toContain(guion.protagonista);
        expect(guion.protagonista.s).toBeLessThan(guion.ruta.trazado.largo);
    });

    it("cada caso borde llega a estar listo en un tiempo acotado", () => {
        const casos: Partial<EscenaGuion>[] = [
            { camionEn: "anillo", duracion: 0 },
            { camionEn: "campo", duracion: 5 },
            { camionEn: "ingreso", ingreso: "cerrado", descarga: true },
            { camionEn: "balanza", descarga: false },
            { camionEn: "tara", descarga: true },
            { camionEn: "playa", cola: 9 },
            { camionEn: "playa", cola: 0 }
        ];
        for (const caso of casos) {
            const guion = crearGuion();
            planificarEscena(guion, escena(caso));
            expect(hastaLista(guion), JSON.stringify(caso)).toBeLessThan(200);
            planificarEscena(guion, escena(caso));
            expect(hastaLista(guion), `repetido ${JSON.stringify(caso)}`).toBeLessThan(200);
        }
    });

    it("llega en la duración pedida mientras el viaje entre en la escala máxima", () => {
        const guion = crearGuion();
        planificarEscena(guion, escena({ camionEn: "tierra", duracion: 9, lluvia: true }));
        const tiempo = hastaLista(guion);
        expect(guion.cortes).toBe(0);
        expect(Math.abs(tiempo - 9)).toBeLessThan(0.6);
    });

    it("reiniciar vuelve al campo, cargado, con la fila inicial", () => {
        const guion = crearGuion();
        planificarEscena(guion, escena({ camionEn: "volcadora", duracion: 0 }));
        hastaLista(guion);
        reiniciarGuion(guion);
        hastaLista(guion);
        const camion = guion.protagonista;
        expect(guion.ruta).toBe(guion.rutas.directa);
        expect(camion.s).toBeCloseTo(guion.rutas.directa.lugares.campo, 6);
        expect(camion.carga).toBe(1);
        expect(camion.enEstacion).toBe(false);
        expect(guion.escena).toEqual(ESCENA_INICIAL);
        expect(guion.escena.cola).toBe(COLA_INICIAL);
        expect(guion.fundido).toBe(0);
    });
});

describe("fila de la playa", () => {
    it("ningún equipo se pisa con otro ni con el protagonista, de 0 a 9", () => {
        const lugares: number[] = [];
        for (let cola = 0; cola <= 9; cola += 1) {
            for (const protagonista of [null, -1, ...Array.from({ length: LUGARES_COLA }, (_, i) => i)]) {
                const cantidad = lugaresDeLaFila(cola, protagonista, lugares);
                expect(cantidad).toBe(Math.min(cola, protagonista !== null && protagonista >= 0 ? LUGARES_COLA - 1 : cola));
                const frentes = lugares.slice(0, cantidad).map((lugar) => frenteEnCola(lugar).x);
                if (protagonista !== null) frentes.push(frenteEnCola(protagonista).x);
                frentes.sort((a, b) => a - b);
                for (let i = 1; i < frentes.length; i += 1) expect(frentes[i] - frentes[i - 1]).toBeGreaterThanOrEqual(LARGO_EQUIPO + 2.9);
            }
        }
    });

    it("todos los lugares quedan sobre la recta del carril, con el equipo derecho", () => {
        expect(PASO_COLA).toBeGreaterThan(LARGO_EQUIPO);
        for (let lugar = -1; lugar < LUGARES_COLA; lugar += 1) {
            const frente = frenteEnCola(lugar).x;
            expect(frente).toBeGreaterThanOrEqual(CARRIL_PLAYA.desde);
            expect(frente + LARGO_EQUIPO).toBeLessThanOrEqual(CARRIL_PLAYA.hasta);
        }
    });
});

describe("rutas del guion", () => {
    const libre = crearDisposicion();
    const rutas = crearRutasGuion(libre);
    const poseGuion: PoseEquipo = { tractor: { x: 0, z: 0, rumbo: 0 }, semi: { x: 0, z: 0, rumbo: 0 } };
    const poseLibre: PoseEquipo = { tractor: { x: 0, z: 0, rumbo: 0 }, semi: { x: 0, z: 0, rumbo: 0 } };

    it("las paradas de la planta caen exactamente donde las del bucle libre", () => {
        for (const ruta of [rutas.directa, rutas.playa]) {
            ruta.estaciones.forEach((estacion, indice) => {
                poseEquipo(ruta.trazado, estacion.sParada, EQUIPO, poseGuion);
                poseEquipo(libre.trazado, libre.estaciones[indice].sParada, EQUIPO, poseLibre);
                expect(Math.hypot(poseGuion.tractor.x - poseLibre.tractor.x, poseGuion.tractor.z - poseLibre.tractor.z), estacion.clave).toBeLessThan(1e-6);
                expect(Math.hypot(poseGuion.semi.x - poseLibre.semi.x, poseGuion.semi.z - poseLibre.semi.z), estacion.clave).toBeLessThan(1e-6);
            });
        }
    });

    it("comparten el camino hasta la bifurcación", () => {
        const a: Pose = { x: 0, z: 0, rumbo: 0 };
        const b: Pose = { x: 0, z: 0, rumbo: 0 };
        for (let s = 0; s <= rutas.bifurcacion; s += 0.25) {
            muestrearTrazado(rutas.directa.trazado, s, a);
            muestrearTrazado(rutas.playa.trazado, s, b);
            expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-6);
        }
    });

    it("nunca pisa el carril contrario", () => {
        const punto: Pose = { x: 0, z: 0, rumbo: 0 };
        for (const ruta of [rutas.directa, rutas.playa]) {
            for (let s = 0; s <= ruta.trazado.largo; s += 0.5) {
                muestrearTrazado(ruta.trazado, s, punto);
                expect(punto.z).toBeLessThan(0);
            }
        }
    });

    it("la lluvia hace más lento el camino de tierra", () => {
        const guion = crearGuion(rutas);
        const { seca, mojada } = rutas.directa.configuracion;
        const desde = rutas.directa.lugares.campo;
        const hasta = rutas.directa.lugares.tierra;
        expect(tiempoDeViaje(guion, mojada, desde, hasta)).toBeGreaterThan(tiempoDeViaje(guion, seca, desde, hasta) * 1.3);
    });
});
