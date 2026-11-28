export type Punto = { x: number; z: number };

/** rumbo = atan2(dz, dx): el ángulo del avance en el plano del suelo. */
export type Pose = { x: number; z: number; rumbo: number };

type Tramo = { x: number; z: number; rumbo: number; largo: number; curvatura: number };

export type Trazado = {
    largo: number;
    paso: number;
    x: Float64Array;
    z: Float64Array;
    rumbo: Float64Array;
    curvatura: Float64Array;
};

export type EstacionRecorrido = { clave: string; sParada: number; duracion: number };

export type CamionRecorrido = {
    id: number;
    /** Posición del paragolpes delantero medida sobre el trazado. */
    s: number;
    v: number;
    a: number;
    /** Estación hacia la que va o en la que está; vale estaciones.length cuando ya sale. */
    indice: number;
    enEstacion: boolean;
    t: number;
    inclinacion: number;
    carga: number;
};

export type ConfiguracionRecorrido = {
    trazado: Trazado;
    perfil: Float64Array;
    estaciones: readonly EstacionRecorrido[];
    indiceVolcadora: number;
    largoEquipo: number;
    separacion: number;
    aceleracion: number;
    frenado: number;
};

export type Recorrido = {
    config: ConfiguracionRecorrido;
    camiones: CamionRecorrido[];
    salieron: number[];
    proximoId: number;
    /** Ningún paragolpes pasa de acá; el que lo alcanza dentro de una estación se queda en ella. Infinity en el bucle libre. */
    tope: number;
};

export type DimensionesEquipo = { ejeTractor: number; quintaRueda: number; distanciaEjeSemi: number };
export type PoseEquipo = { tractor: Pose; semi: Pose };

export const INCLINACION_MAXIMA = (42 * Math.PI) / 180;
export const FASES_VOLCADORA = { calzas: 1.4, subida: 5.5, vuelco: 5.5, bajada: 4.5, liberar: 1.2 };
export const DURACION_VOLCADORA =
    FASES_VOLCADORA.calzas +
    FASES_VOLCADORA.subida +
    FASES_VOLCADORA.vuelco +
    FASES_VOLCADORA.bajada +
    FASES_VOLCADORA.liberar;

export function suave(valor: number): number {
    const u = valor <= 0 ? 0 : valor >= 1 ? 1 : valor;
    return u * u * (3 - 2 * u);
}

function diferenciaAngular(desde: number, hasta: number): number {
    let diferencia = hasta - desde;
    while (diferencia > Math.PI) diferencia -= Math.PI * 2;
    while (diferencia < -Math.PI) diferencia += Math.PI * 2;
    return diferencia;
}

function direccion(desde: Punto, hasta: Punto): Punto {
    const largo = Math.hypot(hasta.x - desde.x, hasta.z - desde.z);
    return { x: (hasta.x - desde.x) / largo, z: (hasta.z - desde.z) / largo };
}

function tramosConCurvas(esquinas: readonly Punto[], radio: number): Tramo[] {
    const tramos: Tramo[] = [];
    let inicio: Punto = esquinas[0];
    for (let i = 1; i < esquinas.length; i += 1) {
        const esquina = esquinas[i];
        const entrada = direccion(esquinas[i - 1], esquina);
        const rumboEntrada = Math.atan2(entrada.z, entrada.x);
        if (i === esquinas.length - 1) {
            const largo = Math.hypot(esquina.x - inicio.x, esquina.z - inicio.z);
            tramos.push({ x: inicio.x, z: inicio.z, rumbo: rumboEntrada, largo, curvatura: 0 });
            break;
        }
        const salida = direccion(esquina, esquinas[i + 1]);
        const giro = Math.atan2(entrada.x * salida.z - entrada.z * salida.x, entrada.x * salida.x + entrada.z * salida.z);
        const tangente = radio * Math.tan(Math.abs(giro) / 2);
        const inicioCurva = { x: esquina.x - entrada.x * tangente, z: esquina.z - entrada.z * tangente };
        const largoRecta = (inicioCurva.x - inicio.x) * entrada.x + (inicioCurva.z - inicio.z) * entrada.z;
        if (largoRecta < 0) throw new Error(`La esquina ${i} del recorrido está demasiado cerca de la anterior.`);
        tramos.push({ x: inicio.x, z: inicio.z, rumbo: rumboEntrada, largo: largoRecta, curvatura: 0 });
        tramos.push({
            x: inicioCurva.x,
            z: inicioCurva.z,
            rumbo: rumboEntrada,
            largo: radio * Math.abs(giro),
            curvatura: Math.sign(giro) / radio
        });
        inicio = { x: esquina.x + salida.x * tangente, z: esquina.z + salida.z * tangente };
    }
    return tramos;
}

function puntoEnTramo(tramo: Tramo, u: number, salida: Pose): void {
    const k = tramo.curvatura;
    if (k === 0) {
        salida.x = tramo.x + Math.cos(tramo.rumbo) * u;
        salida.z = tramo.z + Math.sin(tramo.rumbo) * u;
        salida.rumbo = tramo.rumbo;
        return;
    }
    const rumbo = tramo.rumbo + k * u;
    salida.x = tramo.x + (Math.sin(rumbo) - Math.sin(tramo.rumbo)) / k;
    salida.z = tramo.z - (Math.cos(rumbo) - Math.cos(tramo.rumbo)) / k;
    salida.rumbo = rumbo;
}

/** Rectas unidas por arcos de radio fijo, muestreadas cada `paso` metros de recorrido. */
export function crearTrazado(esquinas: readonly Punto[], radio: number, paso = 0.5): Trazado {
    const tramos = tramosConCurvas(esquinas, radio);
    const total = tramos.reduce((suma, tramo) => suma + tramo.largo, 0);
    const cantidad = Math.floor(total / paso) + 1;
    const trazado: Trazado = {
        largo: (cantidad - 1) * paso,
        paso,
        x: new Float64Array(cantidad),
        z: new Float64Array(cantidad),
        rumbo: new Float64Array(cantidad),
        curvatura: new Float64Array(cantidad)
    };
    const punto: Pose = { x: 0, z: 0, rumbo: 0 };
    let indiceTramo = 0;
    let inicioTramo = 0;
    for (let i = 0; i < cantidad; i += 1) {
        const s = i * paso;
        while (indiceTramo < tramos.length - 1 && s > inicioTramo + tramos[indiceTramo].largo) {
            inicioTramo += tramos[indiceTramo].largo;
            indiceTramo += 1;
        }
        const tramo = tramos[indiceTramo];
        puntoEnTramo(tramo, s - inicioTramo, punto);
        trazado.x[i] = punto.x;
        trazado.z[i] = punto.z;
        trazado.rumbo[i] = punto.rumbo;
        trazado.curvatura[i] = tramo.curvatura;
    }
    return trazado;
}

/** Fuera de [0, largo] sigue en línea recta: el semi de un camión recién aparecido queda detrás del inicio. */
export function muestrearTrazado(trazado: Trazado, s: number, salida: Pose): void {
    const ultimo = trazado.x.length - 1;
    if (s <= 0 || s >= trazado.largo) {
        const indice = s <= 0 ? 0 : ultimo;
        const extra = s <= 0 ? s : s - trazado.largo;
        const rumbo = trazado.rumbo[indice];
        salida.x = trazado.x[indice] + Math.cos(rumbo) * extra;
        salida.z = trazado.z[indice] + Math.sin(rumbo) * extra;
        salida.rumbo = rumbo;
        return;
    }
    const posicion = s / trazado.paso;
    const indice = Math.min(ultimo - 1, Math.floor(posicion));
    const u = posicion - indice;
    salida.x = trazado.x[indice] + (trazado.x[indice + 1] - trazado.x[indice]) * u;
    salida.z = trazado.z[indice] + (trazado.z[indice + 1] - trazado.z[indice]) * u;
    salida.rumbo = trazado.rumbo[indice] + diferenciaAngular(trazado.rumbo[indice], trazado.rumbo[indice + 1]) * u;
}

export function valorEnTrazado(trazado: Trazado, valores: Float64Array, s: number): number {
    const ultimo = valores.length - 1;
    if (s <= 0) return valores[0];
    if (s >= trazado.largo) return valores[ultimo];
    const posicion = s / trazado.paso;
    const indice = Math.min(ultimo - 1, Math.floor(posicion));
    const u = posicion - indice;
    return valores[indice] + (valores[indice + 1] - valores[indice]) * u;
}

export function sMasCercano(trazado: Trazado, punto: Punto): number {
    let mejor = 0;
    let mejorDistancia = Infinity;
    for (let i = 0; i < trazado.x.length; i += 1) {
        const distancia = (trazado.x[i] - punto.x) ** 2 + (trazado.z[i] - punto.z) ** 2;
        if (distancia < mejorDistancia) {
            mejorDistancia = distancia;
            mejor = i;
        }
    }
    return mejor * trazado.paso;
}

/** Tope de velocidad por tramo y por curva, ya rebajado hacia atrás para que siempre se pueda frenar a tiempo. */
export function crearPerfil(
    trazado: Trazado,
    limite: (s: number) => number,
    aceleracionLateral: number,
    frenado: number
): Float64Array {
    const cantidad = trazado.x.length;
    const perfil = new Float64Array(cantidad);
    for (let i = 0; i < cantidad; i += 1) {
        const curvatura = Math.abs(trazado.curvatura[i]);
        const enCurva = curvatura > 0 ? Math.sqrt(aceleracionLateral / curvatura) : Infinity;
        perfil[i] = Math.min(limite(i * trazado.paso), enCurva);
    }
    for (let i = cantidad - 2; i >= 0; i -= 1) {
        perfil[i] = Math.min(perfil[i], Math.sqrt(perfil[i + 1] ** 2 + 2 * frenado * trazado.paso));
    }
    return perfil;
}

const ejeTrasero: Pose = { x: 0, z: 0, rumbo: 0 };

/** El tractor apunta según la tangente en su eje motriz; el semi, desde el punto del trazado una batalla detrás del perno. */
export function poseEquipo(trazado: Trazado, s: number, dimensiones: DimensionesEquipo, salida: PoseEquipo): void {
    const sEje = s - dimensiones.ejeTractor;
    muestrearTrazado(trazado, sEje, salida.tractor);
    const rumbo = salida.tractor.rumbo;
    const pernoX = salida.tractor.x + Math.cos(rumbo) * dimensiones.quintaRueda;
    const pernoZ = salida.tractor.z + Math.sin(rumbo) * dimensiones.quintaRueda;
    muestrearTrazado(trazado, sEje + dimensiones.quintaRueda - dimensiones.distanciaEjeSemi, ejeTrasero);
    salida.semi.x = pernoX;
    salida.semi.z = pernoZ;
    salida.semi.rumbo = Math.atan2(pernoZ - ejeTrasero.z, pernoX - ejeTrasero.x);
}

export function inclinacionVolcadora(t: number): number {
    const fin1 = FASES_VOLCADORA.calzas;
    const fin2 = fin1 + FASES_VOLCADORA.subida;
    const fin3 = fin2 + FASES_VOLCADORA.vuelco;
    const fin4 = fin3 + FASES_VOLCADORA.bajada;
    if (t <= fin1 || t >= fin4) return 0;
    if (t < fin2) return INCLINACION_MAXIMA * suave((t - fin1) / FASES_VOLCADORA.subida);
    if (t < fin3) return INCLINACION_MAXIMA;
    return INCLINACION_MAXIMA * (1 - suave((t - fin3) / FASES_VOLCADORA.bajada));
}

/** El grano empieza a correr pasada la mitad de la subida y la caja queda vacía antes de que la plataforma baje. */
export function cargaVolcadora(t: number): number {
    const inicio = FASES_VOLCADORA.calzas + FASES_VOLCADORA.subida * 0.55;
    const fin = FASES_VOLCADORA.calzas + FASES_VOLCADORA.subida + FASES_VOLCADORA.vuelco - 0.6;
    return 1 - suave((t - inicio) / (fin - inicio));
}

export function crearRecorrido(config: ConfiguracionRecorrido): Recorrido {
    return { config, camiones: [], salieron: [], proximoId: 1, tope: Infinity };
}

function camionNuevo(id: number, s: number, v: number): CamionRecorrido {
    return { id, s, v, a: 0, indice: 0, enEstacion: false, t: 0, inclinacion: 0, carga: 1 };
}

/** Aparece en el inicio ya rodando; si el último camión no deja lugar para frenar, devuelve null y se reintenta luego. */
export function agregarCamion(recorrido: Recorrido): CamionRecorrido | null {
    const { config, camiones } = recorrido;
    const velocidad = valorEnTrazado(config.trazado, config.perfil, 0);
    const ultimo = camiones[camiones.length - 1];
    if (ultimo) {
        const libre = ultimo.s - config.largoEquipo - config.separacion;
        if (libre < (velocidad * velocidad) / (2 * config.frenado) + 2) return null;
    }
    const camion = camionNuevo(recorrido.proximoId, 0, velocidad);
    recorrido.proximoId += 1;
    camiones.push(camion);
    return camion;
}

/** Saca todos los camiones y deja uno detenido en la estación pedida, para saltar de escena sin esperar el recorrido. */
export function reiniciarEnEstacion(recorrido: Recorrido, indice: number): CamionRecorrido {
    const { config } = recorrido;
    recorrido.salieron.length = 0;
    for (const camion of recorrido.camiones) recorrido.salieron.push(camion.id);
    recorrido.camiones.length = 0;
    const estacion = config.estaciones[indice];
    const camion = camionNuevo(recorrido.proximoId, estacion.sParada, 0);
    recorrido.proximoId += 1;
    camion.indice = indice;
    camion.enEstacion = true;
    camion.carga = indice > config.indiceVolcadora ? 0 : 1;
    recorrido.camiones.push(camion);
    return camion;
}

function estacionLibre(recorrido: Recorrido, indice: number, pide: CamionRecorrido): boolean {
    if (indice >= recorrido.config.estaciones.length) return true;
    for (const otro of recorrido.camiones) {
        if (otro !== pide && otro.indice === indice) return false;
    }
    return true;
}

function actualizarEnEstacion(config: ConfiguracionRecorrido, camion: CamionRecorrido): void {
    if (camion.indice !== config.indiceVolcadora) return;
    camion.inclinacion = inclinacionVolcadora(camion.t);
    camion.carga = Math.min(camion.carga, cargaVolcadora(camion.t));
}

/** Sin closures ni objetos nuevos: corre en cada cuadro. Los ids de los que terminaron quedan en recorrido.salieron. */
export function avanzarRecorrido(recorrido: Recorrido, dt: number): void {
    const { config, camiones } = recorrido;
    const estaciones = config.estaciones;
    recorrido.salieron.length = 0;
    for (let i = 0; i < camiones.length; i += 1) {
        const camion = camiones[i];
        if (camion.enEstacion) {
            camion.t += dt;
            actualizarEnEstacion(config, camion);
            const terminoEstacion = camion.t >= estaciones[camion.indice].duracion;
            if (!terminoEstacion || camion.s >= recorrido.tope || !estacionLibre(recorrido, camion.indice + 1, camion)) {
                camion.v = 0;
                camion.a = 0;
                continue;
            }
            camion.enEstacion = false;
            camion.indice += 1;
            camion.t = 0;
        }
        let objetivo = Math.min(recorrido.tope, camion.indice < estaciones.length ? estaciones[camion.indice].sParada : Infinity);
        if (i > 0) objetivo = Math.min(objetivo, camiones[i - 1].s - config.largoEquipo - config.separacion);
        const restante = Math.max(0, objetivo - camion.s);
        const permitida = Math.min(
            valorEnTrazado(config.trazado, config.perfil, camion.s),
            Math.sqrt(2 * config.frenado * restante)
        );
        const velocidad = Math.min(camion.v + config.aceleracion * dt, permitida);
        camion.a = dt > 0 ? (velocidad - camion.v) / dt : 0;
        camion.v = velocidad;
        camion.s = Math.min(objetivo, camion.s + velocidad * dt);
        if (camion.indice < estaciones.length && camion.s >= estaciones[camion.indice].sParada) {
            camion.s = estaciones[camion.indice].sParada;
            camion.v = 0;
            camion.enEstacion = true;
            camion.t = 0;
        }
    }
    while (camiones.length > 0 && camiones[0].s >= config.trazado.largo) {
        const saliente = camiones.shift();
        if (saliente) recorrido.salieron.push(saliente.id);
    }
}
