import * as THREE from "three";
import { coloresPara, dibujarSemiEstacionado, dibujarTractorEstacionado } from "./camion";
import { EQUIPO } from "./disposicion";
import {
    BOCAS,
    CAMINO_CAMPO_X,
    CAMPO,
    CARRIL_PLAYA,
    COLOR_TIERRA,
    FIN_TIERRA_Z,
    frenteEnCola,
    LUGARES_COLA,
    lugaresDeLaFila,
    PLAYA,
    PORTICO_X
} from "./guion";
import type { RutasGuion } from "./guion";
import { aleatorio, texturaLote } from "./paisaje";
import { cartel, dibujarPersona } from "./planta";
import { muestrearTrazado } from "./recorrido";
import type { Pose } from "./recorrido";
import { crearLote } from "./recursos";
import type { Atlas, Lote, Paleta, Recursos } from "./recursos";
import { ALTURA_SUELO, CAPAS_SUELO, dibujarBoca, materialDeCapa, nivelDe, plano } from "./suelo";

const BLANCO = 0xeeede6;
const GALVANIZADO = 0xd2d6d6;
const CONCRETO = 0xa9a69e;
const RIPIO = 0xa59b86;
const VERDE_ETA = 0x2bd46a;
const AMARILLO_ETA = 0xf5c400;
const LLUVIA = { gotas: 1500, alto: 36, velocidad: 24, x0: 400, x1: 545, z0: -155, z1: 2 };

export type EstadoMundo = {
    lluvia: boolean;
    lineaEta: boolean;
    cola: number;
    lugarProtagonista: number | null;
    anillo: "rojo" | "verde";
    /** s del protagonista sobre la ruta directa: la traza del ETA se dibuja sólo por delante del camión. */
    sEta: number;
};

export type Mundo = {
    actualizar: (dt: number, tiempo: number, estado: EstadoMundo) => void;
    /** 0 seco, 1 lloviendo: la escena baja el sol con esto. */
    mojado: () => number;
    /** En las tomas abiertas la sombra de la fila no se distingue y duplica sus triángulos. */
    sombraDeLaFila: (activa: boolean) => void;
};

export type DependenciasMundo = {
    escena: THREE.Scene;
    recursos: Recursos;
    paleta: Paleta;
    lote: Lote;
    atlas: Atlas;
    rutas: RutasGuion;
};

function luminaria(lote: Lote, x: number, z: number, rotY: number): void {
    lote.en(x, 0, z, rotY, () => {
        lote.cilindro(0.11, 9, 0, 4.5, 0, GALVANIZADO, { segmentos: 6, radioAbajo: 0.16 });
        lote.caja(1.6, 0.1, 0.12, 0.7, 8.95, 0, GALVANIZADO);
        lote.caja(0.7, 0.14, 0.4, 1.4, 8.86, 0, 0x3a3f42);
        lote.caja(0.6, 0.03, 0.32, 1.4, 8.78, 0, 0xfff1c2, { material: "luz" });
    });
}

function dibujarPlaya(lote: Lote, atlas: Atlas): void {
    plano(lote, PLAYA.x0, PLAYA.x1, PLAYA.z0, PLAYA.z1, ALTURA_SUELO.banquina, RIPIO, "banquina");
    const pintura = ALTURA_SUELO.pintura;
    for (const z of [PLAYA.carril - 4, PLAYA.carril + 4]) {
        for (let x = CARRIL_PLAYA.desde; x < CARRIL_PLAYA.hasta - 3; x += 6) plano(lote, x, x + 3, z - 0.07, z + 0.07, pintura, 0xe9e7df, "pintura");
    }
    const llamado = frenteEnCola(-1).x - 0.6;
    plano(lote, llamado - 0.2, llamado + 0.2, PLAYA.carril - 2, PLAYA.carril + 2, pintura, 0xe9e7df, "pintura");
    lote.caja(PLAYA.x1 - PLAYA.x0, 0.18, 0.3, (PLAYA.x0 + PLAYA.x1) / 2, 0.09, PLAYA.z0 + 0.15, CONCRETO);
    for (let x = PLAYA.x0 + 20; x < PLAYA.x1 - 10; x += 60) luminaria(lote, x, PLAYA.z0 + 1.2, Math.PI / 2);
    lote.en(PLAYA.salida - 8, 0, PLAYA.z0 + 4.5, 0, () => {
        lote.caja(3, 2.6, 2.6, 0, 1.3, 0, BLANCO);
        lote.caja(3.02, 0.9, 2.62, 0, 1.75, 0, 0x1d2b35);
        lote.caja(3.5, 0.2, 3.1, 0, 2.7, 0, 0x0f6b3f);
    });
    dibujarPersona(lote, PLAYA.salida - 5.5, 0, PLAYA.z0 + 6.2, 2.4, 0xf07a1e);
    cartel(lote, atlas, ["PLAYA DE ESPERA"], 5.2, 1.1, PLAYA.x1 - 2.5, 2.3, PLAYA.z1 - 2.5, Math.PI / 2 - 0.35);
}

/** Pórtico del anillo de 30 km sobre la ruta, con el cartel y la barra de luces de cara a los camiones que llegan. */
function dibujarPortico(lote: Lote, atlas: Atlas): void {
    const alto = 7.4;
    [-15, 15].forEach((z) => {
        lote.caja(0.5, alto + 0.4, 0.5, PORTICO_X, (alto + 0.4) / 2, z, GALVANIZADO);
        lote.caja(1.3, 0.5, 1.3, PORTICO_X, 0.25, z, CONCRETO);
    });
    [alto - 1, alto].forEach((y) => lote.caja(0.22, 0.22, 30.4, PORTICO_X, y, 0, GALVANIZADO));
    for (let z = -15; z < 15; z += 2.5) {
        lote.barra({ x: PORTICO_X, y: alto - 1, z }, { x: PORTICO_X, y: alto, z: z + 2.5 }, 0.08, GALVANIZADO);
        lote.caja(0.08, 1, 0.08, PORTICO_X, alto - 0.5, z, GALVANIZADO);
    }
    cartel(lote, atlas, ["ANILLO 30 KM", "STOP · BANDA HORARIA"], 6.4, 1.8, PORTICO_X + 0.3, alto - 1.55, -2.6, Math.PI / 2, "ruta", false);
    lote.caja(0.3, 0.42, 6.4, PORTICO_X + 0.3, alto - 1.92, -2.6, 0x1c1e20);
    lote.en(PORTICO_X + 0.2, alto - 0.5, 2.2, 0, () => {
        lote.caja(0.5, 0.4, 0.6, 0.2, -0.45, 0, 0x2b3034);
        lote.caja(0.04, 0.22, 0.22, 0.46, -0.45, 0, 0x0c1216);
    });
}

function dibujarTolva(lote: Lote): void {
    const rojo = 0xb5362c;
    lote.caja(2.7, 1.9, 6.4, 0, 2.75, 0, rojo);
    lote.caja(2.8, 0.12, 6.5, 0, 3.75, 0, 0x8c2a22);
    lote.cilindro(0, 1.4, 0, 1.15, 0, rojo, { radioAbajo: 1.9, segmentos: 4, rx: Math.PI, ry: Math.PI / 4, sz: 2.2 });
    lote.caja(0.3, 0.3, 3.2, 0, 0.75, 4.6, 0x2a2c2e);
    [-1.75, 1.75].forEach((x) => {
        lote.cilindro(0.95, 0.7, x, 0.95, 0.4, 0x1b1c1e, { rz: Math.PI / 2, segmentos: 14 });
        lote.cilindro(0.5, 0.72, x, 0.95, 0.4, 0xd9b326, { rz: Math.PI / 2, segmentos: 10 });
    });
    lote.barra({ x: -1.2, y: 2.2, z: 3.0 }, { x: -1.2, y: 4.6, z: 3.4 }, 0.36, rojo);
    lote.barra({ x: -1.2, y: 4.6, z: 3.4 }, { x: -5.0, y: 5.3, z: 2.2 }, 0.32, rojo);
    lote.cilindro(0.22, 0.9, -5.0, 4.85, 2.2, 0x2a2c2e, { segmentos: 8 });
}

function dibujarTractorAgricola(lote: Lote): void {
    const azul = 0x1f4f9a;
    lote.caja(1.2, 1.1, 2.6, 0, 1.45, 0.9, azul);
    lote.caja(1.6, 1.7, 1.6, 0, 2.55, -0.6, azul);
    lote.caja(1.62, 1.1, 1.5, 0, 2.75, -0.55, 0x1d2b35, { sx: 1.01 });
    lote.caja(1.8, 0.12, 1.8, 0, 3.45, -0.6, 0xeeede6);
    [-1.05, 1.05].forEach((x) => {
        lote.cilindro(0.85, 0.55, x, 0.85, -0.9, 0x1b1c1e, { rz: Math.PI / 2, segmentos: 14 });
        lote.cilindro(0.45, 0.4, x, 0.6, 1.7, 0x1b1c1e, { rz: Math.PI / 2, segmentos: 10 });
    });
    lote.cilindro(0.07, 1.2, 0.4, 2.6, 1.6, 0x2a2c2e, { segmentos: 6 });
}

function dibujarCosechadora(lote: Lote): void {
    const verde = 0x3d7a3a;
    lote.caja(3.2, 2.8, 7.5, 0, 2.6, 0, verde);
    lote.caja(3.0, 1.4, 3.2, 0, 4.7, -0.8, 0xd9b326);
    lote.caja(2.0, 1.9, 1.9, 0, 4.9, 2.6, verde);
    lote.caja(2.02, 1.3, 1.92, 0, 5.1, 2.62, 0x1d2b35, { sx: 1.01 });
    lote.caja(2.2, 0.12, 2.2, 0, 5.9, 2.6, 0xeeede6);
    lote.caja(8.6, 0.9, 1.6, 0, 0.75, 5.0, 0xd9b326);
    for (let x = -4; x <= 4; x += 0.8) lote.caja(0.06, 0.25, 0.5, x, 0.35, 5.9, 0x2a2c2e);
    lote.caja(1.4, 1.0, 1.6, 0, 1.3, 3.9, verde);
    lote.barra({ x: 1.6, y: 4.6, z: -1.6 }, { x: 1.6, y: 4.2, z: 3.6 }, 0.28, verde);
    [-1.7, 1.7].forEach((x) => {
        lote.cilindro(0.95, 0.75, x, 0.95, 2.4, 0x1b1c1e, { rz: Math.PI / 2, segmentos: 14 });
        lote.cilindro(0.6, 0.5, x, 0.6, -2.6, 0x1b1c1e, { rz: Math.PI / 2, segmentos: 10 });
    });
}

/** El lote cosechado: piso con rastrojo, alambrado con tranquera y el equipo que acaba de cargar al camión. */
function dibujarCampo(lote: Lote, alambres: number[]): void {
    const tranquera = { oeste: CAMINO_CAMPO_X - 3.8, este: CAMINO_CAMPO_X + 3.8 };
    const poste = (x: number, z: number) => lote.cilindro(0.07, 1.4, x, 0.7, z, 0x6b5a44, { segmentos: 3, abierto: true });
    const lado = (x0: number, z0: number, x1: number, z1: number) => {
        const largo = Math.hypot(x1 - x0, z1 - z0);
        const cantidad = Math.max(1, Math.round(largo / 6));
        for (let i = 0; i <= cantidad; i += 1) poste(x0 + ((x1 - x0) * i) / cantidad, z0 + ((z1 - z0) * i) / cantidad);
        for (const altura of [0.6, 1.1]) alambres.push(x0, altura, z0, x1, altura, z1);
    };
    lado(CAMPO.x0, CAMPO.z0, CAMPO.x1, CAMPO.z0);
    lado(CAMPO.x0, CAMPO.z0, CAMPO.x0, CAMPO.z1);
    lado(CAMPO.x1, CAMPO.z0, CAMPO.x1, CAMPO.z1);
    lado(CAMPO.x0, CAMPO.z1, tranquera.oeste, CAMPO.z1);
    lado(tranquera.este, CAMPO.z1, CAMPO.x1, CAMPO.z1);
    [tranquera.oeste, tranquera.este].forEach((x) => lote.caja(0.22, 1.7, 0.22, x, 0.85, CAMPO.z1, 0x8a8f8c));
    // Tranquera abierta hacia adentro del lote, pegada al alambrado.
    lote.en(tranquera.este, 0, CAMPO.z1, -1.45, () => {
        for (const y of [0.35, 0.65, 0.95, 1.25]) lote.caja(3.5, 0.06, 0.06, -1.8, y, 0, GALVANIZADO);
        lote.barra({ x: -0.1, y: 0.3, z: 0 }, { x: -3.5, y: 1.25, z: 0 }, 0.06, GALVANIZADO);
        lote.caja(0.08, 1.05, 0.08, -3.5, 0.8, 0, GALVANIZADO);
    });
    lote.en(CAMINO_CAMPO_X + 5.4, 0, -86, 0, () => dibujarTolva(lote));
    lote.en(CAMINO_CAMPO_X + 5.4, 0, -78.2, 0, () => dibujarTractorAgricola(lote));
    lote.en(CAMPO.x1 - 32, 0, CAMPO.z0 + 32, -Math.PI / 2 + 0.3, () => dibujarCosechadora(lote));
    dibujarPersona(lote, CAMINO_CAMPO_X + 2.6, 0, -71, 0.6, 0x2d4a73);
    lote.cilindro(1.4, 56, CAMPO.x0 + 6, 0.7, (CAMPO.z0 + CAMPO.z1) / 2 - 8, 0xf1f0ea, { rx: Math.PI / 2, sx: 1.1, segmentos: 14 });
    lote.esfera(1.4, CAMPO.x0 + 6, 0.7, (CAMPO.z0 + CAMPO.z1) / 2 + 20, 0xf1f0ea, { sz: 1.4, sx: 1.1, segmentos: 10 });
    lote.esfera(1.4, CAMPO.x0 + 6, 0.7, (CAMPO.z0 + CAMPO.z1) / 2 - 36, 0xf1f0ea, { sz: 1.4, sx: 1.1, segmentos: 10 });
}

/** Camino de tierra en franjas que no se pisan: huellas oscuras, lomo con pasto y bordes. */
function dibujarCamino(lote: Lote): void {
    const y = ALTURA_SUELO.calle;
    const franjas: [number, number, number][] = [
        [-3, -2.35, COLOR_TIERRA],
        [-2.35, -1.6, 0x7d6a4c],
        [-1.6, -0.45, 0x927d5a],
        [-0.45, 0.45, 0x7f8550],
        [0.45, 1.6, 0x927d5a],
        [1.6, 2.35, 0x7d6a4c],
        [2.35, 3, COLOR_TIERRA]
    ];
    for (const [desde, hasta, color] of franjas) plano(lote, CAMINO_CAMPO_X + desde, CAMINO_CAMPO_X + hasta, CAMPO.z1, FIN_TIERRA_Z, y, color, "barro");
    for (const x of [-1.05, 1.05]) plano(lote, CAMINO_CAMPO_X + x - 0.4, CAMINO_CAMPO_X + x + 0.4, -104, CAMPO.z1, y, 0x9a8460, "barro");
    const boca = BOCAS.find((candidata) => candidata.material === "barro");
    if (boca) dibujarBoca(lote, boca, y);
}

function crearLluvia(recursos: Recursos): { malla: THREE.LineSegments; material: THREE.LineBasicMaterial } {
    const azar = aleatorio(31);
    const posiciones = new Float32Array(LLUVIA.gotas * 2 * 2 * 3);
    for (let i = 0; i < LLUVIA.gotas; i += 1) {
        const x = LLUVIA.x0 + azar() * (LLUVIA.x1 - LLUVIA.x0);
        const z = LLUVIA.z0 + azar() * (LLUVIA.z1 - LLUVIA.z0);
        const y = azar() * LLUVIA.alto;
        // Dos copias apiladas: al bajar un alto entero el bloque vuelve a su lugar sin que se note el salto.
        for (let copia = 0; copia < 2; copia += 1) {
            const base = (i * 2 + copia) * 6;
            posiciones.set([x, y + copia * LLUVIA.alto, z, x - 0.3, y + copia * LLUVIA.alto - 1.4, z], base);
        }
    }
    const geometria = recursos.geometria(new THREE.BufferGeometry());
    geometria.setAttribute("position", new THREE.BufferAttribute(posiciones, 3));
    const material = recursos.material(new THREE.LineBasicMaterial({ color: 0xc4ced6, transparent: true, opacity: 0, depthWrite: false }));
    const malla = new THREE.LineSegments(geometria, material);
    malla.frustumCulled = false;
    malla.visible = false;
    return { malla, material };
}

function crearNubarron(recursos: Recursos, paleta: Paleta): { grupo: THREE.Group; material: THREE.MeshBasicMaterial } {
    const lote = crearLote();
    const azar = aleatorio(77);
    for (let i = 0; i < 12; i += 1) {
        const x = LLUVIA.x0 + 10 + azar() * (LLUVIA.x1 - LLUVIA.x0 - 20);
        const z = LLUVIA.z0 + azar() * (LLUVIA.z1 - LLUVIA.z0);
        lote.esfera(26 + azar() * 18, x, 62 + azar() * 14, z, i % 3 === 0 ? 0x545b62 : 0x666e75, { material: "nube", sy: 0.32, segmentos: 9 });
    }
    const material = recursos.material(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
    const grupo = new THREE.Group();
    lote.construir(grupo, { ...paleta, materiales: { nube: material } }, recursos);
    grupo.visible = false;
    return { grupo, material };
}

/** Cinta del ETA sobre la ruta directa, del campo al ingreso; el tramo de tierra va rayado en amarillo porque ahí se tarda más. */
function crearTrazaEta(recursos: Recursos, rutas: RutasGuion): { malla: THREE.Mesh; material: THREE.MeshBasicMaterial; desde: number; paso: number } {
    const ruta = rutas.directa;
    const desde = ruta.lugares.campo - 1;
    const hasta = ruta.estaciones[0].sParada;
    const paso = 1;
    const tramos = Math.ceil((hasta - desde) / paso);
    const posiciones = new Float32Array(tramos * 4 * 3);
    const colores = new Float32Array(tramos * 4 * 3);
    const indices = new Uint32Array(tramos * 6);
    const punto: Pose = { x: 0, z: 0, rumbo: 0 };
    const verde = new THREE.Color(VERDE_ETA);
    const amarillo = new THREE.Color(AMARILLO_ETA);
    const y = ALTURA_SUELO.pintura + 0.03;
    for (let tramo = 0; tramo < tramos; tramo += 1) {
        const s = desde + tramo * paso;
        const color = s < ruta.finTierra && tramo % 3 === 2 ? amarillo : s < ruta.finTierra && tramo % 3 === 1 ? amarillo : verde;
        for (let lado = 0; lado < 2; lado += 1) {
            muestrearTrazado(ruta.trazado, s + lado * paso, punto);
            const nx = -Math.sin(punto.rumbo) * 0.8;
            const nz = Math.cos(punto.rumbo) * 0.8;
            const base = (tramo * 4 + lado * 2) * 3;
            posiciones.set([punto.x - nx, y, punto.z - nz, punto.x + nx, y, punto.z + nz], base);
            colores.set([color.r, color.g, color.b, color.r, color.g, color.b], base);
        }
        const v = tramo * 4;
        indices.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], tramo * 6);
    }
    const geometria = recursos.geometria(new THREE.BufferGeometry());
    geometria.setAttribute("position", new THREE.BufferAttribute(posiciones, 3));
    geometria.setAttribute("color", new THREE.BufferAttribute(colores, 3));
    geometria.setIndex(new THREE.BufferAttribute(indices, 1));
    geometria.computeBoundingSphere();
    const nivel = CAPAS_SUELO.length + 1;
    const material = recursos.material(
        new THREE.MeshBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            toneMapped: false,
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -nivel,
            polygonOffsetUnits: -2 * nivel
        })
    );
    const malla = new THREE.Mesh(geometria, material);
    malla.visible = false;
    malla.renderOrder = 2;
    return { malla, material, desde, paso };
}

/** Dos InstancedMesh, tractores y semis, cada uno con su color por equipo: la fila entera cuesta dos llamadas. */
type Fila = { actualizar: (cola: number, lugarProtagonista: number | null) => void; mallas: THREE.InstancedMesh[] };

function crearFila(escena: THREE.Scene, recursos: Recursos, paleta: Paleta): Fila {
    const blancos = { cabina: 0xffffff, semi: 0xffffff, lona: 0x8a8f86 };
    const loteTractor = crearLote();
    dibujarTractorEstacionado(loteTractor, blancos);
    const loteSemi = crearLote();
    dibujarSemiEstacionado(loteSemi, blancos, 0);
    const tractores = new THREE.InstancedMesh(loteTractor.geometria(recursos), paleta.materiales.mate, LUGARES_COLA);
    const semis = new THREE.InstancedMesh(loteSemi.geometria(recursos), paleta.materiales.mate, LUGARES_COLA);
    const color = new THREE.Color();
    // Ninguna cabina verde: el protagonista es el único de Sorgo y en la fila tiene que destacarse.
    const cabinas = [0xc7362b, 0xe8e6df, 0x2a5aa0, 0xe0a21e, 0xd9622b];
    for (let i = 0; i < LUGARES_COLA; i += 1) {
        tractores.setColorAt(i, color.setHex(cabinas[(i * 3) % cabinas.length]));
        semis.setColorAt(i, color.setHex(coloresPara(i * 2 + 7).semi));
    }
    for (const malla of [tractores, semis]) {
        malla.castShadow = true;
        malla.receiveShadow = true;
        malla.count = 0;
        escena.add(malla);
    }
    const lugares: number[] = [];
    const matriz = new THREE.Matrix4();
    let colaMostrada = -1;
    let lugarMostrado: number | null = -2;
    const actualizar = (cola: number, lugarProtagonista: number | null): void => {
        if (cola === colaMostrada && lugarProtagonista === lugarMostrado) return;
        colaMostrada = cola;
        lugarMostrado = lugarProtagonista;
        const cantidad = lugaresDeLaFila(cola, lugarProtagonista, lugares);
        for (let i = 0; i < cantidad; i += 1) {
            const frente = frenteEnCola(lugares[i]);
            matriz.makeRotationY(Math.PI).setPosition(frente.x + EQUIPO.ejeTractor, 0, frente.z);
            tractores.setMatrixAt(i, matriz);
            semis.setMatrixAt(i, matriz);
        }
        for (const malla of [tractores, semis]) {
            malla.count = cantidad;
            malla.instanceMatrix.needsUpdate = true;
            malla.computeBoundingSphere();
        }
    };
    return { actualizar, mallas: [tractores, semis] };
}

export function crearMundo({ escena, recursos, paleta, lote, atlas, rutas }: DependenciasMundo): Mundo {
    dibujarPlaya(lote, atlas);
    dibujarPortico(lote, atlas);
    const alambres: number[] = [];
    dibujarCampo(lote, alambres);

    const piso = recursos.material(new THREE.MeshStandardMaterial({ map: texturaLote(recursos, "#c6b58e", "#bcab84", "#d0c19c", 13), roughness: 1 }));
    const geometriaPiso = new THREE.PlaneGeometry(CAMPO.x1 - CAMPO.x0, CAMPO.z1 - CAMPO.z0);
    const uv = geometriaPiso.getAttribute("uv");
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (uv.getX(i) * (CAMPO.x1 - CAMPO.x0)) / 26, (uv.getY(i) * (CAMPO.z1 - CAMPO.z0)) / 26);
    const suelo = new THREE.Mesh(recursos.geometria(geometriaPiso.rotateX(-Math.PI / 2)), piso);
    suelo.position.set((CAMPO.x0 + CAMPO.x1) / 2, ALTURA_SUELO.suelo, (CAMPO.z0 + CAMPO.z1) / 2);
    suelo.receiveShadow = true;
    escena.add(suelo);
    escena.add(
        new THREE.LineSegments(
            recursos.geometria(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(alambres, 3))),
            recursos.material(new THREE.LineBasicMaterial({ color: 0x3d3a36 }))
        )
    );

    const barro = recursos.material(materialDeCapa(nivelDe("calle"), { roughness: 0.95 }));
    const loteCamino = crearLote();
    dibujarCamino(loteCamino);
    loteCamino.construir(escena, { ...paleta, materiales: { barro }, reciben: new Set(["barro"]), proyectan: new Set() }, recursos);
    const charco = recursos.material(
        materialDeCapa(nivelDe("delantal"), { color: 0x5a5a50, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0, vertexColors: false })
    );
    const loteCharcos = crearLote();
    const azarCharcos = aleatorio(4);
    for (let z = CAMPO.z1 + 4; z < FIN_TIERRA_Z - 3; z += 4 + azarCharcos() * 5) {
        const x = CAMINO_CAMPO_X + (azarCharcos() > 0.5 ? 1.05 : -1.05) + (azarCharcos() - 0.5) * 0.3;
        loteCharcos.pieza(new THREE.CircleGeometry(1, 10), x, ALTURA_SUELO.calle, z, 0xffffff, { rx: -Math.PI / 2, sx: 0.5 + azarCharcos() * 0.25, sy: 1.2 + azarCharcos() * 1.4, material: "charco" });
    }
    const charcos = loteCharcos.construir(escena, { ...paleta, materiales: { charco }, reciben: new Set(["charco"]), proyectan: new Set() }, recursos);

    const lluvia = crearLluvia(recursos);
    escena.add(lluvia.malla);
    const nubarron = crearNubarron(recursos, paleta);
    escena.add(nubarron.grupo);
    const eta = crearTrazaEta(recursos, rutas);
    escena.add(eta.malla);
    const totalEta = eta.malla.geometry.index?.count ?? 0;

    const materialLuces = recursos.material(new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false }));
    const loteLuces = crearLote();
    for (let i = 0; i < 9; i += 1) loteLuces.caja(0.06, 0.22, 0.42, PORTICO_X + 0.47, 7.4 - 1.92, -2.6 - 2.8 + i * 0.7, 0xffffff, { material: "luces" });
    loteLuces.construir(escena, { ...paleta, materiales: { luces: materialLuces }, proyectan: new Set(), reciben: new Set() }, recursos);
    let anilloMostrado: EstadoMundo["anillo"] | null = null;

    const fila = crearFila(escena, recursos, paleta);
    let mojado = 0;

    return {
        mojado: () => mojado,
        sombraDeLaFila(activa) {
            for (const malla of fila.mallas) malla.castShadow = activa;
        },
        actualizar(dt, tiempo, estado) {
            mojado += ((estado.lluvia ? 1 : 0) - mojado) * Math.min(1, dt * 0.9);
            if (Math.abs(mojado - (estado.lluvia ? 1 : 0)) < 0.002) mojado = estado.lluvia ? 1 : 0;
            barro.color.setScalar(1 - 0.38 * mojado);
            barro.roughness = 0.95 - 0.4 * mojado;
            piso.color.setScalar(1 - 0.3 * mojado);
            charco.opacity = 0.85 * mojado;
            for (const malla of charcos) malla.visible = mojado > 0.01;
            lluvia.material.opacity = 0.5 * mojado;
            lluvia.malla.visible = mojado > 0.01;
            if (lluvia.malla.visible) lluvia.malla.position.y = -((tiempo * LLUVIA.velocidad) % LLUVIA.alto);
            nubarron.material.opacity = 0.92 * mojado;
            nubarron.grupo.visible = mojado > 0.01;

            if (estado.anillo !== anilloMostrado) {
                anilloMostrado = estado.anillo;
                materialLuces.color.setHex(estado.anillo === "verde" ? 0x2bff6a : 0xff3020);
            }
            fila.actualizar(estado.cola, estado.lugarProtagonista);

            const objetivoEta = estado.lineaEta ? 0.92 : 0;
            eta.material.opacity += (objetivoEta - eta.material.opacity) * Math.min(1, dt * 2.5);
            eta.malla.visible = eta.material.opacity > 0.01;
            if (eta.malla.visible) {
                const tramo = Math.max(0, Math.floor((estado.sEta - eta.desde) / eta.paso));
                const inicio = Math.min(totalEta, tramo * 6);
                eta.malla.geometry.setDrawRange(inicio, totalEta - inicio);
            }
        }
    };
}
