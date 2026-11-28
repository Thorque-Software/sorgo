import { describe, expect, it } from "vitest";
import { crearDisposicion, EQUIPO, INDICE_VOLCADORA, LARGO_EQUIPO, SEPARACION } from "./disposicion";
import {
    agregarCamion,
    avanzarRecorrido,
    crearRecorrido,
    INCLINACION_MAXIMA,
    muestrearTrazado,
    poseEquipo
} from "./recorrido";
import type { CamionRecorrido, Pose, PoseEquipo, Recorrido } from "./recorrido";

const DT = 1 / 30;
const DIEZ_MINUTOS = 10 * 60;

function poseVacia(): PoseEquipo {
    return { tractor: { x: 0, z: 0, rumbo: 0 }, semi: { x: 0, z: 0, rumbo: 0 } };
}

function simular(maxCamiones: number, segundos: number, alCuadro: (recorrido: Recorrido) => void): Recorrido {
    const recorrido = crearRecorrido(crearDisposicion().configuracion);
    for (let cuadro = 0; cuadro < segundos / DT; cuadro += 1) {
        if (recorrido.camiones.length < maxCamiones) agregarCamion(recorrido);
        avanzarRecorrido(recorrido, DT);
        alCuadro(recorrido);
    }
    return recorrido;
}

describe("recorrido del camión", () => {
    it("pasa por todas las estaciones en orden y sale", () => {
        const { estaciones } = crearDisposicion();
        const visitadas: string[] = [];
        let salio = false;
        let anterior = false;
        simular(1, 400, (recorrido) => {
            const camion = recorrido.camiones[0] as CamionRecorrido | undefined;
            if (recorrido.salieron.includes(1)) salio = true;
            if (!camion || camion.id !== 1) return;
            if (camion.enEstacion && !anterior) visitadas.push(estaciones[camion.indice].clave);
            anterior = camion.enEstacion;
        });
        expect(visitadas).toEqual(estaciones.map((estacion) => estacion.clave));
        expect(salio).toBe(true);
    });

    it("nunca deja dos camiones a menos de un equipo más la separación", () => {
        let menor = Infinity;
        simular(5, DIEZ_MINUTOS, (recorrido) => {
            for (let i = 1; i < recorrido.camiones.length; i += 1) {
                menor = Math.min(menor, recorrido.camiones[i - 1].s - recorrido.camiones[i].s);
            }
        });
        expect(menor).toBeGreaterThanOrEqual(LARGO_EQUIPO + SEPARACION - 1e-9);
    });

    it("inclina la plataforma hasta el máximo y la deja en cero exacto antes de moverse, con la caja vacía", () => {
        const maximos = new Map<number, number>();
        const fallas: string[] = [];
        const enVolcadora = new Set<number>();
        simular(4, DIEZ_MINUTOS, (recorrido) => {
            for (const camion of recorrido.camiones) {
                if (camion.inclinacion > 0 && camion.v !== 0) fallas.push(`${camion.id} se mueve inclinado`);
                maximos.set(camion.id, Math.max(maximos.get(camion.id) ?? 0, camion.inclinacion));
                if (camion.enEstacion && camion.indice === INDICE_VOLCADORA) enVolcadora.add(camion.id);
                const yaDescargo = camion.indice > INDICE_VOLCADORA;
                if (yaDescargo && camion.v > 0 && enVolcadora.has(camion.id)) {
                    enVolcadora.delete(camion.id);
                    if (camion.inclinacion !== 0) fallas.push(`${camion.id} arranca con ${camion.inclinacion}`);
                    if (camion.carga !== 0) fallas.push(`${camion.id} arranca con carga ${camion.carga}`);
                }
                if (yaDescargo && camion.carga !== 0) fallas.push(`${camion.id} sale con carga`);
            }
        });
        expect(fallas).toEqual([]);
        const inclinados = [...maximos.values()].filter((maximo) => maximo > 0);
        expect(inclinados.length).toBeGreaterThan(3);
        for (const maximo of inclinados) expect(maximo).toBeCloseTo(INCLINACION_MAXIMA, 6);
    });

    it("no se traba en diez minutos con la planta llena", () => {
        let terminados = 0;
        let ultimoTerminado = 0;
        let tiempo = 0;
        simular(5, DIEZ_MINUTOS, (recorrido) => {
            tiempo += DT;
            if (recorrido.salieron.length > 0) {
                terminados += recorrido.salieron.length;
                ultimoTerminado = tiempo;
            }
        });
        expect(terminados).toBeGreaterThan(10);
        expect(tiempo - ultimoTerminado).toBeLessThan(60);
    });
});

describe("disposición de la planta", () => {
    const { trazado, estaciones } = crearDisposicion();
    const dimensiones = EQUIPO;

    it("separa las estaciones más que un equipo", () => {
        for (let i = 1; i < estaciones.length; i += 1) {
            expect(estaciones[i].sParada - estaciones[i - 1].sParada).toBeGreaterThan(LARGO_EQUIPO + SEPARACION);
        }
    });

    it("deja el equipo derecho en cada parada", () => {
        const pose = poseVacia();
        for (const estacion of estaciones) {
            poseEquipo(trazado, estacion.sParada, dimensiones, pose);
            const quiebre = Math.abs(Math.atan2(Math.sin(pose.tractor.rumbo - pose.semi.rumbo), Math.cos(pose.tractor.rumbo - pose.semi.rumbo)));
            expect(quiebre, estacion.clave).toBeLessThan(1e-3);
        }
    });

    it("el frente del semi nunca toca la cola de la cabina", () => {
        const pose = poseVacia();
        const traseraCabina = dimensiones.ejeTractor - dimensiones.traseraCabina;
        let peor = -Infinity;
        for (let s = 0; s <= trazado.largo; s += 0.25) {
            poseEquipo(trazado, s, dimensiones, pose);
            const { tractor, semi } = pose;
            for (const lado of [1, -1]) {
                const lateral = (dimensiones.anchoSemi / 2) * lado;
                const x = semi.x + Math.cos(semi.rumbo) * dimensiones.frenteSemi - Math.sin(semi.rumbo) * lateral;
                const z = semi.z + Math.sin(semi.rumbo) * dimensiones.frenteSemi + Math.cos(semi.rumbo) * lateral;
                const adelante = (x - tractor.x) * Math.cos(tractor.rumbo) + (z - tractor.z) * Math.sin(tractor.rumbo);
                peor = Math.max(peor, adelante);
            }
        }
        expect(peor).toBeLessThan(traseraCabina - 0.3);
    });

    it("muestrea el trazado de forma continua", () => {
        const punto: Pose = { x: 0, z: 0, rumbo: 0 };
        const previo: Pose = { x: 0, z: 0, rumbo: 0 };
        muestrearTrazado(trazado, 0, previo);
        for (let s = 0.1; s <= trazado.largo; s += 0.1) {
            muestrearTrazado(trazado, s, punto);
            expect(Math.hypot(punto.x - previo.x, punto.z - previo.z)).toBeLessThan(0.11);
            previo.x = punto.x;
            previo.z = punto.z;
        }
    });
});
