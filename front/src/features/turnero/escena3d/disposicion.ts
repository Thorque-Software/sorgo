import { crearPerfil, crearTrazado, DURACION_VOLCADORA, sMasCercano } from "./recorrido";
import type { ConfiguracionRecorrido, Punto, Trazado } from "./recorrido";

/** Medidas en metros de un tractor con cabina adelantada y un semirremolque cerealero de tres ejes, desde el paragolpes. */
export const EQUIPO = {
    ejeDelantero: 1.4,
    ejeTractor: 5,
    quintaRueda: 0.3,
    traseraCabina: 2.3,
    ventanilla: 1.25,
    anchoCabina: 2.5,
    frenteSemi: 1.1,
    distanciaEjeSemi: 9,
    ejesSemi: [7.7, 9, 10.3],
    colaSemi: 11.4,
    anchoSemi: 2.6,
    radioRueda: 0.52,
    pisoSemi: 1.35
};

/** Del paragolpes a la cola del semi. */
export const LARGO_EQUIPO = EQUIPO.ejeTractor - EQUIPO.quintaRueda + EQUIPO.colaSemi;
export const SEPARACION = 5;
export const RADIO_GIRO = 12;
export const CARRIL_IDA = -1.85;
export const CARRIL_VUELTA = 1.85;

/** Ruta a lo largo de X; la planta queda del lado -Z. Se circula por la derecha: entra y sale doblando a la derecha. */
export const ESQUINAS_RECORRIDO: readonly Punto[] = [
    { x: 330, z: CARRIL_IDA },
    { x: 55, z: CARRIL_IDA },
    { x: 55, z: -80 },
    { x: -50, z: -80 },
    { x: -50, z: CARRIL_IDA },
    { x: -440, z: CARRIL_IDA }
];

export type ClaveEstacion = "ingreso" | "calado" | "balanza" | "volcadora" | "tara" | "salida";

type Parada = { clave: ClaveEstacion; frente: Punto; duracion: number };

/** Dónde queda el paragolpes al frenar en cada estación. Cada una tiene un equipo entero de recta antes para que llegue derecho. */
export const PARADAS: readonly Parada[] = [
    { clave: "ingreso", frente: { x: 55, z: -36 }, duracion: 4.4 },
    { clave: "calado", frente: { x: 55, z: -62 }, duracion: 8.5 },
    { clave: "balanza", frente: { x: 22, z: -80 }, duracion: 4.6 },
    { clave: "volcadora", frente: { x: -12, z: -80 }, duracion: DURACION_VOLCADORA },
    { clave: "tara", frente: { x: -50, z: -44 }, duracion: 4.6 },
    { clave: "salida", frente: { x: -50, z: -16 }, duracion: 3.2 }
];

export const INDICE_VOLCADORA = PARADAS.findIndex((parada) => parada.clave === "volcadora");

export const VELOCIDAD_RUTA = 17;
export const VELOCIDAD_PLANTA = 7;
const ACELERACION = 1.5;
const FRENADO = 1.9;
export const ACELERACION_LATERAL = 1.4;

export type EstacionDispuesta = { clave: ClaveEstacion; sParada: number; duracion: number };

export type Disposicion = {
    trazado: Trazado;
    estaciones: EstacionDispuesta[];
    configuracion: ConfiguracionRecorrido;
    /** Tramo del trazado con la velocidad baja de la planta, de la entrada a la vuelta a la ruta. */
    tramoPlanta: { desde: number; hasta: number };
};

export function crearDisposicion(): Disposicion {
    const trazado = crearTrazado(ESQUINAS_RECORRIDO, RADIO_GIRO);
    const desdePlanta = sMasCercano(trazado, { x: ESQUINAS_RECORRIDO[1].x + RADIO_GIRO, z: CARRIL_IDA });
    const hastaPlanta = sMasCercano(trazado, { x: ESQUINAS_RECORRIDO[4].x - RADIO_GIRO - 6, z: CARRIL_IDA });
    const perfil = crearPerfil(
        trazado,
        (s) => (s > desdePlanta && s < hastaPlanta ? VELOCIDAD_PLANTA : VELOCIDAD_RUTA),
        ACELERACION_LATERAL,
        FRENADO
    );
    const estaciones = PARADAS.map((parada) => ({
        clave: parada.clave,
        sParada: sMasCercano(trazado, parada.frente),
        duracion: parada.duracion
    }));
    return {
        trazado,
        estaciones,
        tramoPlanta: { desde: desdePlanta, hasta: hastaPlanta },
        configuracion: {
            trazado,
            perfil,
            estaciones,
            indiceVolcadora: INDICE_VOLCADORA,
            largoEquipo: LARGO_EQUIPO,
            separacion: SEPARACION,
            aceleracion: ACELERACION,
            frenado: FRENADO
        }
    };
}
