import {
    ACELERACION_LATERAL,
    CARRIL_IDA,
    crearDisposicion,
    ESQUINAS_RECORRIDO,
    LARGO_EQUIPO,
    RADIO_GIRO,
    VELOCIDAD_PLANTA,
    VELOCIDAD_RUTA
} from "./disposicion";
import type { Disposicion, EstacionDispuesta } from "./disposicion";
import { avanzarRecorrido, crearPerfil, crearRecorrido, crearTrazado, muestrearTrazado, sMasCercano } from "./recorrido";
import type { CamionRecorrido, ConfiguracionRecorrido, Pose, Punto, Recorrido, Trazado } from "./recorrido";
import type { EscenaGuion, LugarGuion } from "./tipos";

/** El mundo antes de la planta queda del lado de la planta (-Z): el camión sólo dobla a la derecha y nunca cruza el carril contrario. */
export const CAMINO_CAMPO_X = 470;
export const CAMPO = { x0: 420, x1: 540, z0: -150, z1: -62 };
/** Donde el camino de tierra se encuentra con la banquina. */
export const FIN_TIERRA_Z = -12;
export const PORTICO_X = 405;
export const PLAYA = { entrada: 350, salida: 116, carril: -26, x0: 100, x1: 368, z0: -38, z1: -12 };
/** Un equipo más tres metros: la fila de una playa real va más apretada que la separación en marcha. */
export const PASO_COLA = LARGO_EQUIPO + 3;
export const LUGARES_COLA = 10;
export const COLA_INICIAL = 4;
/** Recta del carril de la playa, entre la curva de entrada y la de salida. */
export const CARRIL_PLAYA = { desde: PLAYA.salida + RADIO_GIRO, hasta: PLAYA.entrada - RADIO_GIRO };

const INICIO: Punto = { x: CAMINO_CAMPO_X, z: -110 };
const FRENTE_CAMPO: Punto = { x: CAMINO_CAMPO_X, z: -76 };
const FRENTE_TIERRA: Punto = { x: CAMINO_CAMPO_X, z: -15 };
const FRENTE_ANILLO: Punto = { x: 383, z: CARRIL_IDA };
const FRENTE_RUTA: Punto = { x: 90, z: CARRIL_IDA };
/** Punto de la última recta antes de la planta que comparten el bucle libre y las dos rutas del guion. */
const PUNTO_COMUN: Punto = { x: 80, z: CARRIL_IDA };
const VELOCIDAD_TIERRA = { seca: 8, mojada: 4.5 };
const VELOCIDAD_PLAYA = 6;
/** Más de tres veces la velocidad real ya no se lee como un viaje: pasado ese punto la escena corta y arranca más cerca. */
export const FACTOR_MAXIMO = 3;
const FACTOR_MINIMO = 0.5;
export const FUNDIDO = { baja: 0.3, sube: 0.5 };
const DT_SIMULACION = 1 / 30;
const VIAJE_MAXIMO = 240;
const LLEGADA = 0.01;

export const PAPELES = ["DNI", "Licencia", "Cédulas", "Seguro", "VTV", "Carta de porte", "Cupo"] as const;
export const SEGUNDOS_POR_PAPEL = 1.6;
export const INICIO_PAPELES = 0.8;
/** El último papel queda tildado un momento antes de dar la revisión por terminada. */
export const DURACION_MANUAL = INICIO_PAPELES + PAPELES.length * SEGUNDOS_POR_PAPEL + 0.6;
export const DURACION_CERRADO = 1.2;

export const ESCENA_INICIAL: EscenaGuion = {
    vista: "aerea",
    camionEn: "campo",
    duracion: 0,
    lluvia: false,
    lineaEta: false,
    cola: COLA_INICIAL,
    anillo: "rojo",
    ingreso: "cerrado",
    descarga: false
};

type LugarDeRuta = "campo" | "tierra" | "anillo" | "ruta";

export type RutaGuion = {
    nombre: "directa" | "playa";
    trazado: Trazado;
    configuracion: { seca: ConfiguracionRecorrido; mojada: ConfiguracionRecorrido };
    estaciones: EstacionDispuesta[];
    lugares: Record<LugarDeRuta, number>;
    /** s del guion menos s del bucle libre: desde la ruta hasta la salida es el mismo camino. */
    desfase: number;
    finTierra: number;
};

export type RutasGuion = {
    directa: RutaGuion;
    playa: RutaGuion;
    /** Hasta acá las dos rutas son la misma: el camión puede cambiar de una a otra sin cortar. */
    bifurcacion: number;
    /** El ingreso con QR dura lo mismo que en el bucle libre; manual y cerrado lo cambian. */
    duracionQr: number;
};

type Corte = { ruta: RutaGuion; s: number; lugarEnCola: number | null; escena: EscenaGuion; tope: number };

export type Guion = {
    rutas: RutasGuion;
    ruta: RutaGuion;
    recorrido: Recorrido;
    protagonista: CamionRecorrido;
    /** Lo que muestra el mundo; cambia en el pico del fundido, o de una vez si no hay corte. */
    escena: EscenaGuion;
    corte: Corte | null;
    /** Escala del tiempo de viaje para llegar en la duración pedida; las estaciones corren siempre a 1x. */
    factor: number;
    fundido: number;
    fase: "nada" | "baja" | "sube";
    /** Sube en cada corte: la cámara salta al nuevo encuadre en vez de viajar por todo el mapa. */
    cortes: number;
    lista: boolean;
    /** Lugar del protagonista en la fila de la playa; -1 es el primero, ya llamado a la salida. */
    lugarEnCola: number | null;
    prueba: Recorrido;
};

const pose: Pose = { x: 0, z: 0, rumbo: 0 };

/** Exacto sobre una recta aunque el trazado esté muestreado cada medio metro. */
export function sEnRecta(trazado: Trazado, punto: Punto): number {
    const s = sMasCercano(trazado, punto);
    muestrearTrazado(trazado, s, pose);
    return s + (punto.x - pose.x) * Math.cos(pose.rumbo) + (punto.z - pose.z) * Math.sin(pose.rumbo);
}

export function frenteEnCola(lugar: number): Punto {
    return { x: CARRIL_PLAYA.desde + 2 + PASO_COLA * (lugar + 1), z: PLAYA.carril };
}

export function sEnCola(ruta: RutaGuion, lugar: number): number {
    return sEnRecta(ruta.trazado, frenteEnCola(lugar));
}

/** Los equipos llenan la fila desde adelante y saltean el lugar del protagonista. Escribe en salida y devuelve cuántos hay. */
export function lugaresDeLaFila(cola: number, lugarProtagonista: number | null, salida: number[]): number {
    const cantidad = Math.max(0, Math.min(LUGARES_COLA - 1, Math.round(cola)));
    let ocupados = 0;
    for (let lugar = 0; lugar < LUGARES_COLA && ocupados < cantidad; lugar += 1) {
        if (lugar === lugarProtagonista) continue;
        salida[ocupados] = lugar;
        ocupados += 1;
    }
    return ocupados;
}

function crearRuta(nombre: RutaGuion["nombre"], esquinas: Punto[], libre: Disposicion): RutaGuion {
    const trazado = crearTrazado(esquinas, RADIO_GIRO);
    const desfase = sEnRecta(trazado, PUNTO_COMUN) - sEnRecta(libre.trazado, PUNTO_COMUN);
    const finTierra = sEnRecta(trazado, { x: CAMINO_CAMPO_X, z: FIN_TIERRA_Z });
    const conLote = nombre === "playa";
    const desdeLote = conLote ? sEnRecta(trazado, { x: PLAYA.entrada + RADIO_GIRO, z: CARRIL_IDA }) : -1;
    const hastaLote = conLote ? sEnRecta(trazado, { x: PLAYA.salida - RADIO_GIRO, z: CARRIL_IDA }) : -1;
    const desdePlanta = libre.tramoPlanta.desde + desfase;
    const hastaPlanta = libre.tramoPlanta.hasta + desfase;
    const limite = (tierra: number) => (s: number) => {
        if (s < finTierra) return tierra;
        if (s > desdeLote && s < hastaLote) return VELOCIDAD_PLAYA;
        if (s > desdePlanta && s < hastaPlanta) return VELOCIDAD_PLANTA;
        return VELOCIDAD_RUTA;
    };
    const base = libre.configuracion;
    const estaciones = libre.estaciones.map((estacion) => ({ ...estacion, sParada: estacion.sParada + desfase }));
    const configurar = (tierra: number): ConfiguracionRecorrido => ({
        ...base,
        trazado,
        estaciones,
        perfil: crearPerfil(trazado, limite(tierra), ACELERACION_LATERAL, base.frenado)
    });
    return {
        nombre,
        trazado,
        configuracion: { seca: configurar(VELOCIDAD_TIERRA.seca), mojada: configurar(VELOCIDAD_TIERRA.mojada) },
        estaciones,
        lugares: {
            campo: sEnRecta(trazado, FRENTE_CAMPO),
            tierra: sEnRecta(trazado, FRENTE_TIERRA),
            anillo: sEnRecta(trazado, FRENTE_ANILLO),
            ruta: sEnRecta(trazado, FRENTE_RUTA)
        },
        desfase,
        finTierra
    };
}

export function crearRutasGuion(libre: Disposicion = crearDisposicion()): RutasGuion {
    const planta = ESQUINAS_RECORRIDO.slice(1);
    const cruce: Punto = { x: CAMINO_CAMPO_X, z: CARRIL_IDA };
    const directa = crearRuta("directa", [INICIO, cruce, ...planta], libre);
    const playa = crearRuta(
        "playa",
        [
            INICIO,
            cruce,
            { x: PLAYA.entrada, z: CARRIL_IDA },
            { x: PLAYA.entrada, z: PLAYA.carril },
            { x: PLAYA.salida, z: PLAYA.carril },
            { x: PLAYA.salida, z: CARRIL_IDA },
            ...planta
        ],
        libre
    );
    return {
        directa,
        playa,
        bifurcacion: sEnRecta(directa.trazado, { x: PLAYA.entrada + RADIO_GIRO, z: CARRIL_IDA }),
        duracionQr: libre.estaciones[0].duracion
    };
}

function camionNuevo(id: number): CamionRecorrido {
    return { id, s: 0, v: 0, a: 0, indice: 0, enEstacion: false, t: 0, inclinacion: 0, carga: 1 };
}

export const ID_PROTAGONISTA = 1_000_000;

export const BORDE_ASFALTO = 3.65;

/** Un camino que sale de la ruta hacia -Z: ancho, radios de las esquinas y hasta qué distancia del eje llega la boca. */
export type Boca = {
    x: number;
    ancho: number;
    radioOeste: number;
    radioEste: number;
    hasta: number;
    color: number;
    material: string;
};

export const ANCHO_CALLE = 7.8;
/** Hasta acá llega la curva de radio 12 que sale del carril; la calle de la planta arranca ahí, al ras de la boca. */
export const FONDO_BOCA_PLANTA = 13.9;
const CONCRETO_CALLE = 0x8f8d88;
const RIPIO = 0xa59b86;
export const COLOR_TIERRA = 0x9a8460;

/** Bocas del lado de la planta. El radio grande va del lado hacia el que dobla el camión, que barre más. */
export const BOCAS: readonly Boca[] = [
    { x: ESQUINAS_RECORRIDO[1].x, ancho: ANCHO_CALLE, radioOeste: 5, radioEste: 10.5, hasta: FONDO_BOCA_PLANTA, color: CONCRETO_CALLE, material: "calle" },
    { x: ESQUINAS_RECORRIDO[4].x, ancho: ANCHO_CALLE, radioOeste: 10.5, radioEste: 5, hasta: FONDO_BOCA_PLANTA, color: CONCRETO_CALLE, material: "calle" },
    { x: PLAYA.entrada, ancho: ANCHO_CALLE, radioOeste: 5, radioEste: 10.5, hasta: -PLAYA.z1, color: RIPIO, material: "calle" },
    { x: PLAYA.salida, ancho: ANCHO_CALLE, radioOeste: 10.5, radioEste: 5, hasta: -PLAYA.z1, color: RIPIO, material: "calle" },
    { x: CAMINO_CAMPO_X, ancho: 6, radioOeste: 10.5, radioEste: 5, hasta: -FIN_TIERRA_Z, color: COLOR_TIERRA, material: "barro" },
    { x: -330, ancho: 8, radioOeste: 4, radioEste: 4, hasta: 12, color: COLOR_TIERRA, material: "calle" }
];

export function tramoDeBoca(boca: Boca): [number, number] {
    return [boca.x - boca.ancho / 2 - boca.radioOeste, boca.x + boca.ancho / 2 + boca.radioEste];
}

export function crearGuion(rutas: RutasGuion = crearRutasGuion()): Guion {
    const ruta = rutas.directa;
    const recorrido = crearRecorrido(ruta.configuracion.seca);
    const protagonista = camionNuevo(ID_PROTAGONISTA);
    recorrido.camiones.push(protagonista);
    const prueba = crearRecorrido(ruta.configuracion.seca);
    prueba.camiones.push(camionNuevo(0));
    const guion: Guion = {
        rutas,
        ruta,
        recorrido,
        protagonista,
        escena: ESCENA_INICIAL,
        corte: null,
        factor: 1,
        fundido: 0,
        fase: "nada",
        cortes: 0,
        lista: false,
        lugarEnCola: null,
        prueba
    };
    ubicar(guion, { ruta, s: ruta.lugares.campo, lugarEnCola: null, escena: ESCENA_INICIAL, tope: ruta.lugares.campo });
    guion.lista = true;
    return guion;
}

function configuracionDe(ruta: RutaGuion, escena: EscenaGuion): ConfiguracionRecorrido {
    return escena.lluvia ? ruta.configuracion.mojada : ruta.configuracion.seca;
}

function aplicarIngreso(guion: Guion, ruta: RutaGuion, escena: EscenaGuion): void {
    const duracion = escena.ingreso === "manual" ? DURACION_MANUAL : escena.ingreso === "cerrado" ? DURACION_CERRADO : guion.rutas.duracionQr;
    ruta.estaciones[0].duracion = duracion;
}

function elegirRuta(guion: Guion, escena: EscenaGuion): RutaGuion {
    const { directa, playa, bifurcacion } = guion.rutas;
    if (escena.camionEn === "playa") return playa;
    // Ya en la playa o después de ella, la planta queda adelante sobre la misma ruta.
    if (guion.ruta === playa && guion.protagonista.s > bifurcacion) return playa;
    return directa;
}

function indiceEstacion(ruta: RutaGuion, lugar: LugarGuion): number {
    return ruta.estaciones.findIndex((estacion) => estacion.clave === lugar);
}

/** Hasta dónde va el protagonista: el lugar pedido, o con descarga la salida (o la tara, si es lo pedido). */
export function topeDe(ruta: RutaGuion, escena: EscenaGuion, lugarEnCola: number | null): number {
    if (escena.camionEn === "playa") return sEnCola(ruta, lugarEnCola ?? 0);
    const indice = indiceEstacion(ruta, escena.camionEn);
    if (indice < 0) return ruta.lugares[escena.camionEn as LugarDeRuta];
    if (!escena.descarga) return ruta.estaciones[indice].sParada;
    const final = escena.camionEn === "tara" || escena.camionEn === "salida" ? indice : ruta.estaciones.length - 1;
    return ruta.estaciones[final].sParada;
}

/** Lugares de la ruta en orden; el corte arranca del anterior al destino para que se vea llegar. */
function lugarAnterior(ruta: RutaGuion, tope: number, rutas: RutasGuion): number {
    let anterior = -Infinity;
    const candidatos = [ruta.lugares.campo, ruta.lugares.tierra, ruta.lugares.anillo, ruta.lugares.ruta];
    if (ruta === rutas.playa) candidatos.push(sEnCola(ruta, -1));
    for (const estacion of ruta.estaciones) candidatos.push(estacion.sParada);
    for (const s of candidatos) if (s < tope - 0.5 && s > anterior) anterior = s;
    return anterior === -Infinity ? tope : anterior;
}

function primeraEstacionDesde(ruta: RutaGuion, s: number): number {
    const indice = ruta.estaciones.findIndex((estacion) => estacion.sParada > s + LLEGADA);
    return indice < 0 ? ruta.estaciones.length : indice;
}

/** Segundos a velocidad real desde s, parado, hasta el tope o hasta la primera estación del camino. */
export function tiempoDeViaje(guion: Guion, config: ConfiguracionRecorrido, s: number, tope: number): number {
    const prueba = guion.prueba;
    const camion = prueba.camiones[0];
    prueba.config = config;
    prueba.tope = tope;
    camion.s = s;
    camion.v = 0;
    camion.a = 0;
    camion.t = 0;
    camion.enEstacion = false;
    camion.indice = config.estaciones.findIndex((estacion) => estacion.sParada > s + LLEGADA);
    if (camion.indice < 0) camion.indice = config.estaciones.length;
    let tiempo = 0;
    while (tiempo < VIAJE_MAXIMO) {
        if (camion.enEstacion || (camion.v === 0 && camion.s >= tope - LLEGADA && tiempo > 0)) return tiempo;
        avanzarRecorrido(prueba, DT_SIMULACION);
        tiempo += DT_SIMULACION;
    }
    return tiempo;
}

function inicioTrasCorte(guion: Guion, config: ConfiguracionRecorrido, desde: number, tope: number, duracion: number): number {
    if (duracion <= 0 || desde >= tope) return tope;
    const limite = duracion * FACTOR_MAXIMO;
    if (tiempoDeViaje(guion, config, desde, tope) <= limite) return desde;
    let lejos = desde;
    let cerca = tope;
    for (let paso = 0; paso < 22; paso += 1) {
        const medio = (lejos + cerca) / 2;
        if (tiempoDeViaje(guion, config, medio, tope) > limite) lejos = medio;
        else cerca = medio;
    }
    return cerca;
}

function factorPara(guion: Guion, config: ConfiguracionRecorrido, s: number, tope: number, duracion: number): number {
    if (duracion <= 0) return 1;
    const viaje = tiempoDeViaje(guion, config, s, tope);
    return Math.max(FACTOR_MINIMO, Math.min(FACTOR_MAXIMO, viaje / duracion));
}

const ocupados: number[] = [];

function hayFilaAdelante(guion: Guion, ruta: RutaGuion, cola: number): boolean {
    const cantidad = lugaresDeLaFila(cola, guion.lugarEnCola, ocupados);
    for (let i = 0; i < cantidad; i += 1) if (sEnCola(ruta, ocupados[i]) > guion.protagonista.s + LLEGADA) return true;
    return false;
}

/** En el carril de la playa con equipos adelante no se puede seguir: pasan las horas de espera en un corte y sale primero. */
function bloqueadoPorLaFila(guion: Guion, ruta: RutaGuion, tope: number, cola: number): boolean {
    if (ruta !== guion.rutas.playa || guion.ruta !== ruta) return false;
    const s = guion.protagonista.s;
    return s > guion.rutas.bifurcacion && s < sEnCola(ruta, -1) - 0.5 && tope > s + 0.5 && hayFilaAdelante(guion, ruta, cola);
}

function ubicar(guion: Guion, corte: Corte): void {
    const { s, escena, tope } = corte;
    const ruta = s <= guion.rutas.bifurcacion && escena.camionEn !== "playa" ? guion.rutas.directa : corte.ruta;
    const camion = guion.protagonista;
    const config = configuracionDe(ruta, escena);
    aplicarIngreso(guion, ruta, escena);
    guion.ruta = ruta;
    guion.recorrido.config = config;
    guion.recorrido.tope = tope;
    guion.escena = escena;
    guion.lugarEnCola = ruta === guion.rutas.playa ? corte.lugarEnCola : null;
    const estacion = ruta.estaciones.findIndex((candidata) => Math.abs(candidata.sParada - s) < LLEGADA);
    camion.s = s;
    camion.v = 0;
    camion.a = 0;
    camion.t = 0;
    camion.inclinacion = 0;
    camion.enEstacion = estacion >= 0;
    camion.indice = estacion >= 0 ? estacion : primeraEstacionDesde(ruta, s);
    camion.carga = camion.indice > config.indiceVolcadora ? 0 : 1;
    guion.factor = factorPara(guion, config, s, tope, escena.duracion);
}

function empezarFundido(guion: Guion, corte: Corte): void {
    guion.corte = corte;
    guion.lista = false;
    if (guion.fase !== "baja") guion.fase = "baja";
}

/** Planifica el cuadro: corta con un fundido si el destino queda atrás, la fila tapa el paso o el viaje no entra en la duración. */
export function planificarEscena(guion: Guion, escena: EscenaGuion, forzarCorte = false): void {
    const camion = guion.protagonista;
    const ruta = elegirRuta(guion, escena);
    const enLaFila = guion.ruta === guion.rutas.playa && guion.lugarEnCola !== null && guion.lugarEnCola >= 0;
    const lugarEnCola = escena.camionEn === "playa" ? (enLaFila ? guion.lugarEnCola : Math.min(LUGARES_COLA - 1, Math.max(0, Math.round(escena.cola)))) : guion.lugarEnCola;
    const tope = topeDe(ruta, escena, lugarEnCola);
    const compatible = ruta === guion.ruta || camion.s <= guion.rutas.bifurcacion;
    const yaEsta = compatible && Math.abs(tope - camion.s) < LLEGADA && !guion.corte;
    const atras = tope < camion.s - LLEGADA;
    const bloqueado = compatible && bloqueadoPorLaFila(guion, ruta, tope, escena.cola);
    guion.lista = false;
    if (forzarCorte || !compatible || atras || bloqueado || (escena.duracion <= 0 && !yaEsta)) {
        const config = configuracionDe(ruta, escena);
        const desde = bloqueado ? sEnCola(ruta, -1) : Math.max(lugarAnterior(ruta, tope, guion.rutas), atras || !compatible ? -Infinity : camion.s);
        empezarFundido(guion, {
            ruta,
            s: inicioTrasCorte(guion, config, desde, tope, escena.duracion),
            lugarEnCola: bloqueado ? -1 : lugarEnCola,
            escena,
            tope
        });
        return;
    }
    guion.corte = null;
    guion.ruta = ruta;
    guion.escena = escena;
    guion.lugarEnCola = ruta === guion.rutas.playa ? lugarEnCola : null;
    const config = configuracionDe(ruta, escena);
    aplicarIngreso(guion, ruta, escena);
    guion.recorrido.config = config;
    guion.recorrido.tope = tope;
    const viaje = inicioTrasCorte(guion, config, camion.s, tope, escena.duracion);
    if (viaje > camion.s + LLEGADA) {
        empezarFundido(guion, { ruta, s: viaje, lugarEnCola, escena, tope });
        return;
    }
    guion.factor = camion.enEstacion ? 1 : factorPara(guion, config, camion.s, tope, escena.duracion);
}

export function reiniciarGuion(guion: Guion): void {
    planificarEscena(guion, ESCENA_INICIAL, true);
}

function accionTerminada(guion: Guion): boolean {
    const camion = guion.protagonista;
    if (!camion.enEstacion) return true;
    return camion.t >= guion.ruta.estaciones[camion.indice].duracion;
}

function llego(guion: Guion): boolean {
    const camion = guion.protagonista;
    return camion.v === 0 && camion.s >= guion.recorrido.tope - LLEGADA;
}

/** Sin objetos nuevos: corre en cada cuadro. */
export function avanzarGuion(guion: Guion, dt: number): void {
    if (guion.fase === "baja") {
        guion.fundido = Math.min(1, guion.fundido + dt / FUNDIDO.baja);
        if (guion.fundido >= 1) {
            if (guion.corte) ubicar(guion, guion.corte);
            guion.corte = null;
            guion.cortes += 1;
            guion.fase = "sube";
        }
    } else if (guion.fase === "sube") {
        guion.fundido = Math.max(0, guion.fundido - dt / FUNDIDO.sube);
        if (guion.fundido <= 0) guion.fase = "nada";
    }
    const camion = guion.protagonista;
    avanzarRecorrido(guion.recorrido, camion.enEstacion ? dt : dt * guion.factor);
    if (camion.enEstacion) guion.factor = 1;
    guion.lista = guion.fase === "nada" && !guion.corte && llego(guion) && accionTerminada(guion);
}

/** El paragolpes en coordenadas del bucle libre: la planta anima sus estaciones con ese s. */
export function sEnPlanta(guion: Guion): number {
    return guion.protagonista.s - guion.ruta.desfase;
}
