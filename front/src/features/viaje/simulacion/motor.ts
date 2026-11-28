// Motor de la simulación de camiones: funciones puras sobre números, sin
// React ni Leaflet, para poder razonarlas y probarlas por separado.

export type Punto = [number, number];
export type Corredor = { nombre: string; geometria: Punto[] };

export type CorredorMedido = { puntos: Punto[]; kmAcumulado: number[]; largoKm: number };
export type Camion = { corredor: number; km: number; esperaSegundos: number };
export type Segmento = { puntos: Punto[]; celda: string };
export type NivelDeCarga = "fluido" | "lento" | "cargado";

// 1 segundo real = 2 minutos simulados: un viaje de 150 km se ve en poco más de un minuto.
const FACTOR_TIEMPO = 120;
const VELOCIDAD_LIBRE_KMH = 70;
const KM_POR_SEGUNDO = (VELOCIDAD_LIBRE_KMH * FACTOR_TIEMPO) / 3600;

// Camiones en una celda de ~1 km a partir de los cuales la marcha se frena a
// la mitad: así la congestión aparece sola donde se juntan los corredores.
const CAMIONES_QUE_FRENAN_A_LA_MITAD = 6;
const DESCARGA_SEGUNDOS = { min: 20, max: 60 };
const LARGO_SEGMENTO_KM = 1;

const KM_POR_GRADO = 111.32;

function distanciaKm([lat1, lon1]: Punto, [lat2, lon2]: Punto): number {
    const dy = (lat2 - lat1) * KM_POR_GRADO;
    const dx = (lon2 - lon1) * KM_POR_GRADO * Math.cos((lat1 * Math.PI) / 180);
    return Math.hypot(dx, dy);
}

export function medirCorredor({ geometria }: Corredor): CorredorMedido {
    const kmAcumulado = [0];
    for (let i = 1; i < geometria.length; i++) kmAcumulado.push(kmAcumulado[i - 1] + distanciaKm(geometria[i - 1], geometria[i]));
    return { puntos: geometria, kmAcumulado, largoKm: kmAcumulado[kmAcumulado.length - 1] };
}

export function posicionEn({ puntos, kmAcumulado }: CorredorMedido, km: number): Punto {
    let bajo = 0;
    let alto = kmAcumulado.length - 1;
    while (alto - bajo > 1) {
        const medio = (bajo + alto) >> 1;
        if (kmAcumulado[medio] <= km) bajo = medio;
        else alto = medio;
    }
    const tramo = kmAcumulado[alto] - kmAcumulado[bajo] || 1;
    const t = Math.min(1, Math.max(0, (km - kmAcumulado[bajo]) / tramo));
    const [lat1, lon1] = puntos[bajo];
    const [lat2, lon2] = puntos[alto];
    return [lat1 + (lat2 - lat1) * t, lon1 + (lon2 - lon1) * t];
}

// Celdas de 0,01° (~1 km): dos corredores que comparten la ruta caen en la
// misma celda y suman sus camiones, como pasa en la realidad cerca del puerto.
export const celdaDe = ([lat, lon]: Punto): string => `${Math.round(lat * 100)}:${Math.round(lon * 100)}`;

const corredorAlAzar = (cantidad: number, azar: () => number) => Math.floor(azar() * cantidad);

export function crearCamiones(cantidad: number, corredores: CorredorMedido[], azar: () => number = Math.random): Camion[] {
    return Array.from({ length: cantidad }, () => {
        const corredor = corredorAlAzar(corredores.length, azar);
        return { corredor, km: azar() * corredores[corredor].largoKm, esperaSegundos: 0 };
    });
}

export function contarPorCelda(camiones: Camion[], corredores: CorredorMedido[]): Map<string, number> {
    const cuenta = new Map<string, number>();
    for (const camion of camiones) {
        const celda = celdaDe(posicionEn(corredores[camion.corredor], camion.km));
        cuenta.set(celda, (cuenta.get(celda) ?? 0) + 1);
    }
    return cuenta;
}

function avanzarUno(camion: Camion, corredores: CorredorMedido[], densidad: Map<string, number>, segundos: number, azar: () => number): Camion {
    if (camion.esperaSegundos > 0) {
        const espera = camion.esperaSegundos - segundos;
        // Terminó de descargar: vuelve a salir desde algún acopio.
        if (espera <= 0) return { corredor: corredorAlAzar(corredores.length, azar), km: 0, esperaSegundos: 0 };
        return { ...camion, esperaSegundos: espera };
    }

    const corredor = corredores[camion.corredor];
    const enLaCelda = densidad.get(celdaDe(posicionEn(corredor, camion.km))) ?? 0;
    const km = camion.km + (KM_POR_SEGUNDO * segundos) / (1 + enLaCelda / CAMIONES_QUE_FRENAN_A_LA_MITAD);

    if (km < corredor.largoKm) return { ...camion, km };
    const descarga = DESCARGA_SEGUNDOS.min + azar() * (DESCARGA_SEGUNDOS.max - DESCARGA_SEGUNDOS.min);
    return { ...camion, km: corredor.largoKm, esperaSegundos: descarga };
}

export function avanzarCamiones(
    camiones: Camion[],
    corredores: CorredorMedido[],
    densidad: Map<string, number>,
    segundos: number,
    azar: () => number = Math.random
): Camion[] {
    return camiones.map((camion) => avanzarUno(camion, corredores, densidad, segundos, azar));
}

// Tramos de ~1 km para pintar la ruta: cada uno toma el color de su celda.
export function partirEnSegmentos(corredor: CorredorMedido): Segmento[] {
    const segmentos: Segmento[] = [];
    let actual: Punto[] = [corredor.puntos[0]];
    let inicioKm = 0;

    for (let i = 1; i < corredor.puntos.length; i++) {
        actual.push(corredor.puntos[i]);
        if (corredor.kmAcumulado[i] - inicioKm >= LARGO_SEGMENTO_KM || i === corredor.puntos.length - 1) {
            segmentos.push({ puntos: actual, celda: celdaDe(posicionEn(corredor, (inicioKm + corredor.kmAcumulado[i]) / 2)) });
            actual = [corredor.puntos[i]];
            inicioKm = corredor.kmAcumulado[i];
        }
    }
    return segmentos;
}

export function nivelDeCarga(camionesEnLaCelda: number): NivelDeCarga {
    if (camionesEnLaCelda >= 8) return "cargado";
    if (camionesEnLaCelda >= 3) return "lento";
    return "fluido";
}
