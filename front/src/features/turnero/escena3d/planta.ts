import * as THREE from "three";
import type { Turno } from "../engine/types";
import { EQUIPO, LARGO_EQUIPO } from "./disposicion";
import type { ClaveEstacion, Disposicion } from "./disposicion";
import { ESQUINAS_RECORRIDO } from "./disposicion";
import { ANCHO_CALLE, FONDO_BOCA_PLANTA, INICIO_PAPELES, PAPELES, SEGUNDOS_POR_PAPEL, sEnRecta } from "./guion";
import { FASES_INGRESO, FASES_SALIDA, FASES_TARA, formatoPeso, PESOS, pesoMostrado } from "./lecturas";
import { FASES_VOLCADORA, muestrearTrazado } from "./recorrido";
import type { CamionRecorrido, Pose } from "./recorrido";
import { crearLote, crearPantalla, fuente, lienzo, texturaDeLienzo } from "./recursos";
import type { Atlas, EstiloCartel, Lote, Paleta, Pantalla, Recursos } from "./recursos";
import { ALTURA_SUELO, plano } from "./suelo";
import type { EscenaGuion } from "./tipos";

const CONCRETO = 0xa9a69e;
const CONCRETO_CLARO = 0xbdbab1;
const ACERO = 0x7d858b;
const ACERO_OSCURO = 0x4b5257;
const AMARILLO = 0xe9b51c;
const BLANCO = 0xeeede6;
const VIDRIO = 0x1d2b35;
const GALVANIZADO = 0xd2d6d6;
const ALTO_VENTANILLA = 2.78;
/** En el marco de la volcadora, la bisagra queda justo detrás de la cola del semi. */
const BISAGRA_X = -LARGO_EQUIPO - 0.1;
const LARGO_PLATAFORMA = 18;
const SILOS = [-46, -28, -10];
const SILO_Z = -103;
const RADIO_SILO = 7.5;
const ALTO_SILO = 21;
const NORIA = { x: 10, z: -96, alto: 40 };
const ALTO_GALERIA = 31;
const ALTO_PLATAFORMA = 0.36;
/** El visor de la balanza queda delante del paragolpes y mira a la cámara: no tapa al camión. */
const VISOR = { x: 5.2, z: -5.6, rotY: Math.PI + 0.36, y: 3.95, ancho: 4.3, alto: 2.15 };
/** El cabezal del lector gira hacia adelante: la pantalla mira a la ventanilla y a la toma del ingreso a la vez. */
export const GIRO_LECTOR = 1.05;
/** Pizarra de la revisión manual, del lado del chofer y de cara a la toma. */
const PIZARRA = { x: -4.6, z: -3.6, rotY: 2.3, ancho: 1.28, alto: 1.6 };
const SEMAFORO = { x: 2.3, z: 3.2 };
const ANILLO_LECTOR: Record<EstadoLector, number> = { espera: 0x9fd3ff, leyendo: 0xffb21c, cerrado: 0x6a1c14, manual: 0x2b3034 };
const ALTO_NAVE = 17;
const RAMPA = 2.8;

export type DependenciasPlanta = {
    escena: THREE.Scene;
    recursos: Recursos;
    paleta: Paleta;
    lote: Lote;
    atlas: Atlas;
    disposicion: Disposicion;
};

export type EntradaPlanta = {
    dt: number;
    tiempo: number;
    camiones: readonly CamionRecorrido[];
    turnoDe: (id: number) => Turno | null;
    nivel: number;
    caudal: number;
    ingreso: EscenaGuion["ingreso"];
    /** El camión se queda frente a la barrera: en la revisión manual no se levanta aunque terminen los papeles. */
    retenerIngreso: boolean;
};

export type Planta = {
    actualizar: (entrada: EntradaPlanta) => void;
    /** Matriz de mundo que inclina el camión con la plataforma: gira alrededor de la bisagra trasera. */
    bisagra: (inclinacion: number, salida: THREE.Matrix4) => void;
    hundimiento: (indice: number) => number;
    /** Altura de la calzada sobre el trazado: las balanzas están elevadas con rampas cortas. */
    altura: (s: number) => number;
    pose: (clave: ClaveEstacion) => Pose;
    invalidarPantallas: () => void;
    /** Centro de la reja de la fosa, donde cae el grano. */
    fosa: THREE.Vector3;
};

function camionEn(camiones: readonly CamionRecorrido[], indice: number): CamionRecorrido | null {
    for (const camion of camiones) if (camion.indice === indice && camion.enEstacion) return camion;
    return null;
}

/** true si algún equipo tiene parte de su largo sobre la posición s (con margen), para no bajar una barrera encima. */
function hayEquipoSobre(camiones: readonly CamionRecorrido[], s: number): boolean {
    for (const camion of camiones) if (camion.s > s - 0.6 && camion.s - LARGO_EQUIPO < s + 1.2) return true;
    return false;
}

function resorte(estado: { valor: number; velocidad: number }, objetivo: number, dt: number, rigidez: number, amortiguacion: number): void {
    const paso = Math.min(dt, 1 / 30);
    estado.velocidad += (rigidez * (objetivo - estado.valor) - amortiguacion * estado.velocidad) * paso;
    estado.valor += estado.velocidad * paso;
}

export function cartel(lote: Lote, atlas: Atlas, lineas: string[], ancho: number, alto: number, x: number, base: number, z: number, rotY: number, estilo: EstiloCartel = "ruta", postes = true): void {
    lote.en(x, 0, z, rotY, () => {
        if (postes) {
            [-1, 1].forEach((lado) => lote.caja(0.12, base + alto, 0.12, lado * (ancho / 2 - 0.35), (base + alto) / 2, -0.08, ACERO_OSCURO));
        }
        lote.caja(ancho + 0.1, alto + 0.1, 0.06, 0, base + alto / 2, -0.04, 0x3a3f42);
        const pieza = atlas.cartel(lineas, ancho, alto, estilo);
        lote.pieza(pieza.geometria, 0, base + alto / 2, 0.0, 0xffffff, { material: pieza.material });
    });
}

export function dibujarPersona(lote: Lote, x: number, y: number, z: number, rotY: number, chaleco = 0xc8dc1e, sentado = false): void {
    lote.en(x, y, z, rotY, () => {
        if (!sentado) {
            lote.caja(0.15, 0.82, 0.17, 0, 0.41, -0.1, 0x27344a);
            lote.caja(0.15, 0.82, 0.17, 0, 0.41, 0.1, 0x27344a);
            lote.caja(0.2, 0.1, 0.17, 0.04, 0.05, -0.1, 0x2a2622);
            lote.caja(0.2, 0.1, 0.17, 0.04, 0.05, 0.1, 0x2a2622);
        }
        const torso = sentado ? 0.55 : 1.13;
        lote.caja(0.26, 0.62, 0.44, 0, torso, 0, chaleco);
        lote.caja(0.27, 0.06, 0.45, 0, torso - 0.1, 0, 0xd8dcdc);
        lote.caja(0.27, 0.06, 0.45, 0, torso + 0.12, 0, 0xd8dcdc);
        [-0.28, 0.28].forEach((lado) => lote.caja(0.12, 0.58, 0.12, 0, torso - 0.02, lado, 0x3b4a63));
        lote.esfera(0.12, 0, torso + 0.45, 0, 0xc79b7a, { segmentos: 8 });
        lote.esfera(0.135, 0, torso + 0.5, 0, 0xf3f2ec, { segmentos: 8, sy: 0.7 });
    });
}

function dibujarBaranda(lote: Lote, x0: number, z0: number, x1: number, z1: number, y: number, color = AMARILLO): void {
    const largo = Math.hypot(x1 - x0, z1 - z0);
    const tramos = Math.max(1, Math.round(largo / 1.6));
    for (let i = 0; i <= tramos; i += 1) {
        const u = i / tramos;
        lote.caja(0.06, 1.05, 0.06, x0 + (x1 - x0) * u, y + 0.52, z0 + (z1 - z0) * u, color);
    }
    lote.barra({ x: x0, y: y + 1.05, z: z0 }, { x: x1, y: y + 1.05, z: z1 }, 0.06, color);
    lote.barra({ x: x0, y: y + 0.55, z: z0 }, { x: x1, y: y + 0.55, z: z1 }, 0.05, color);
}

function dibujarDelantal(lote: Lote, x0: number, x1: number, ancho: number, paradaX: number): void {
    plano(lote, x0, x1, -ancho / 2, ancho / 2, ALTURA_SUELO.delantal, CONCRETO_CLARO, "delantal");
    plano(lote, paradaX + 0.325, paradaX + 0.675, -1.8, 1.8, ALTURA_SUELO.pintura, BLANCO, "pintura");
    [-1, 1].forEach((lado) => {
        lote.cilindro(0.13, 0.95, x1 - 0.4, 0.5, lado * (ancho / 2 - 0.3), AMARILLO, { segmentos: 8 });
        lote.cilindro(0.13, 0.95, x0 + 0.4, 0.5, lado * (ancho / 2 - 0.3), AMARILLO, { segmentos: 8 });
    });
}

function dibujarBarrera(lote: Lote): void {
    for (let i = 0; i < 6; i += 1) lote.caja(0.11, 0.13, 0.77, 0, 0, -0.39 - i * 0.77, i % 2 === 0 ? 0xd2321f : BLANCO);
    lote.caja(0.3, 0.32, 0.55, 0, 0, 0.42, ACERO_OSCURO);
    lote.caja(0.2, 0.2, 0.2, 0, 0, 0, 0x2a2d30);
}

function texturaQr(ctx: CanvasRenderingContext2D, token: string): void {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 128, 128);
    let semilla = Array.from(token).reduce((valor, caracter) => (valor * 31 + caracter.charCodeAt(0)) >>> 0, 7);
    const azar = () => {
        semilla = (semilla * 1664525 + 1013904223) >>> 0;
        return semilla / 0xffffffff;
    };
    const modulos = 21;
    const lado = 112 / modulos;
    ctx.save();
    ctx.translate(8, 8);
    ctx.fillStyle = "#111311";
    for (let fila = 0; fila < modulos; fila += 1) {
        for (let columna = 0; columna < modulos; columna += 1) if (azar() < 0.5) ctx.fillRect(columna * lado, fila * lado, lado, lado);
    }
    for (const [fila, columna] of [[0, 0], [14, 0], [0, 14]]) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(columna * lado - 1, fila * lado - 1, 8 * lado, 8 * lado);
        ctx.fillStyle = "#111311";
        ctx.fillRect(columna * lado, fila * lado, 7 * lado, 7 * lado);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect((columna + 1) * lado, (fila + 1) * lado, 5 * lado, 5 * lado);
        ctx.fillStyle = "#111311";
        ctx.fillRect((columna + 2) * lado, (fila + 2) * lado, 3 * lado, 3 * lado);
    }
    ctx.restore();
}

type EstadoLector = "espera" | "leyendo" | "cerrado" | "manual";

const AVISO_LECTOR: Record<EstadoLector, { texto: string; color: string }> = {
    espera: { texto: "ACERCÁ TU QR", color: "#cfe6ff" },
    leyendo: { texto: "LEYENDO QR", color: "#ffb21c" },
    cerrado: { texto: "INGRESO CERRADO", color: "#ff6a5a" },
    manual: { texto: "CONTROL MANUAL", color: "#ffb21c" }
};

function dibujarLector(visor: Pantalla, turno: Turno | null, estado: EstadoLector): void {
    const { ctx, ancho, alto } = visor;
    ctx.fillStyle = turno ? "#0b6a40" : "#101418";
    ctx.fillRect(0, 0, ancho, alto);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (turno) {
        ctx.fillStyle = "#ffffff";
        ctx.font = fuente(700, 40);
        ctx.fillText(`TURNO ${turno.slotInicio}`, ancho / 2, alto * 0.33, ancho - 16);
        ctx.font = fuente(700, 34);
        ctx.fillText(`DÁRSENA ${turno.darsena}`, ancho / 2, alto * 0.72, ancho - 16);
    } else {
        ctx.fillStyle = AVISO_LECTOR[estado].color;
        ctx.font = fuente(700, 36);
        ctx.fillText(AVISO_LECTOR[estado].texto, ancho / 2, alto / 2, ancho - 16);
    }
    visor.subir();
}

/** Achica la letra hasta que el texto entra en el ancho: el visor nunca desborda aunque cambie la tipografía. */
function letraQueEntra(ctx: CanvasRenderingContext2D, texto: string, tamano: number, ancho: number, familia: "display" | "mono"): number {
    ctx.font = fuente(700, tamano, familia);
    const medido = ctx.measureText(texto).width;
    return medido <= ancho ? tamano : Math.floor((tamano * ancho) / medido);
}

/** Cada fila: el rótulo en su renglón y los kilos debajo, alineados a la derecha. */
function dibujarVisor(ctx: CanvasRenderingContext2D, ancho: number, alto: number, filas: [string, string, string][]): void {
    const margen = 18;
    ctx.fillStyle = "#121412";
    ctx.fillRect(0, 0, ancho, alto);
    ctx.strokeStyle = "#3a3f3a";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, ancho - 6, alto - 6);
    const altoFila = (alto - margen * 2) / filas.length;
    const util = ancho - margen * 2;
    filas.forEach(([etiqueta, valor, color], indice) => {
        const arriba = margen + altoFila * indice;
        const rotulo = `${etiqueta} · kg`;
        const letraRotulo = letraQueEntra(ctx, rotulo, Math.min(34, altoFila * 0.24), util, "display");
        ctx.fillStyle = "#c9cdc6";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = fuente(700, letraRotulo, "display");
        ctx.fillText(rotulo, margen, arriba + 2);
        const disponible = altoFila - letraRotulo - 14;
        const letraValor = letraQueEntra(ctx, valor, disponible / 0.74, util, "mono");
        ctx.fillStyle = color;
        ctx.textAlign = "right";
        ctx.textBaseline = "alphabetic";
        ctx.font = fuente(700, letraValor, "mono");
        ctx.fillText(valor, ancho - margen, arriba + altoFila - 6);
    });
}

function dibujarPizarra(pizarra: Pantalla, revisados: number): void {
    const { ctx, ancho, alto } = pizarra;
    const margen = 16;
    ctx.fillStyle = "#f4f4ef";
    ctx.fillRect(0, 0, ancho, alto);
    ctx.strokeStyle = "#1d1f1c";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, ancho - 6, alto - 6);
    ctx.fillStyle = "#1d1f1c";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = fuente(700, letraQueEntra(ctx, "Papeles", 34, ancho - margen * 2, "display"), "display");
    ctx.fillText("Papeles", margen, 34);
    const altoFila = (alto - 64 - margen) / PAPELES.length;
    PAPELES.forEach((papel, indice) => {
        const y = 64 + altoFila * indice;
        const centro = y + altoFila / 2;
        const listo = indice < revisados;
        if (indice === revisados) {
            ctx.fillStyle = "#f5c400";
            ctx.fillRect(margen - 6, y + 2, ancho - (margen - 6) * 2, altoFila - 4);
        }
        ctx.strokeStyle = "#1d1f1c";
        ctx.lineWidth = 3;
        ctx.strokeRect(margen, centro - 11, 22, 22);
        if (listo) {
            ctx.strokeStyle = "#0b6a40";
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(margen + 4, centro);
            ctx.lineTo(margen + 10, centro + 7);
            ctx.lineTo(margen + 20, centro - 8);
            ctx.stroke();
        }
        ctx.fillStyle = listo || indice === revisados ? "#1d1f1c" : "#6f746e";
        ctx.font = fuente(700, letraQueEntra(ctx, papel, Math.min(28, altoFila * 0.62), ancho - margen * 2 - 36, "display"), "display");
        ctx.fillText(papel, margen + 34, centro + 1);
    });
    pizarra.subir();
}

export function crearPlanta({ escena, recursos, paleta, lote, atlas, disposicion }: DependenciasPlanta): Planta {
    const { trazado, estaciones } = disposicion;
    const poses = new Map<ClaveEstacion, Pose>();
    const indices = new Map<ClaveEstacion, number>();
    estaciones.forEach((estacion, indice) => {
        const pose: Pose = { x: 0, z: 0, rumbo: 0 };
        muestrearTrazado(trazado, estacion.sParada, pose);
        poses.set(estacion.clave, pose);
        indices.set(estacion.clave, indice);
    });
    const poseDe = (clave: ClaveEstacion): Pose => poses.get(clave) as Pose;
    const indiceDe = (clave: ClaveEstacion): number => indices.get(clave) as number;
    const sParadaDe = (clave: ClaveEstacion): number => estaciones[indiceDe(clave)].sParada;

    function marco(clave: ClaveEstacion): THREE.Group {
        const pose = poseDe(clave);
        const grupo = new THREE.Group();
        grupo.position.set(pose.x, 0, pose.z);
        grupo.rotation.y = -pose.rumbo;
        escena.add(grupo);
        return grupo;
    }

    function enEstacion(clave: ClaveEstacion, dibujar: () => void): void {
        const pose = poseDe(clave);
        lote.en(pose.x, 0, pose.z, -pose.rumbo, dibujar);
    }

    function dinamico(padre: THREE.Object3D, dibujar: (loteLocal: Lote) => void): THREE.Mesh[] {
        const loteLocal = crearLote();
        dibujar(loteLocal);
        return loteLocal.construir(padre, paleta, recursos);
    }

    // Los visores se redibujan sólo cuando cambia lo que muestran; al cargar la tipografía se fuerza un repintado.
    const reiniciosVisor: (() => void)[] = [];
    const pantalla = (ancho: number, alto: number): Pantalla => crearPantalla(recursos, ancho, alto);

    // Patio de la planta, calles internas sobre el trazado y carteles de la ruta.
    plano(lote, -84, 142, -150, -12, ALTURA_SUELO.suelo, 0xb3a78b, "suelo");
    // La calle arranca y termina al ras de las bocas de la ruta: ninguna losa queda encima del asfalto.
    const desde = sEnRecta(trazado, { x: ESQUINAS_RECORRIDO[1].x, z: -FONDO_BOCA_PLANTA });
    const hasta = sEnRecta(trazado, { x: ESQUINAS_RECORRIDO[4].x, z: -FONDO_BOCA_PLANTA });
    const mitadCalle = ANCHO_CALLE / 2;
    const calle: number[] = [];
    const indicesCalle: number[] = [];
    const borde: number[] = [];
    const punto: Pose = { x: 0, z: 0, rumbo: 0 };
    let filas = 0;
    const tramosCalle = Math.ceil(hasta - desde);
    for (let paso = 0; paso <= tramosCalle; paso += 1) {
        const s = desde + ((hasta - desde) * paso) / tramosCalle;
        muestrearTrazado(trazado, s, punto);
        const nx = -Math.sin(punto.rumbo);
        const nz = Math.cos(punto.rumbo);
        calle.push(punto.x - nx * mitadCalle, 0, punto.z - nz * mitadCalle, punto.x + nx * mitadCalle, 0, punto.z + nz * mitadCalle);
        if (filas > 0) {
            const a = (filas - 1) * 2;
            indicesCalle.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
        if (Math.floor(s - desde) % 6 < 3) {
            for (const lado of [-3.65, 3.65]) borde.push(punto.x + nx * lado, punto.z + nz * lado, punto.rumbo);
        }
        filas += 1;
    }
    const geometriaCalle = new THREE.BufferGeometry();
    geometriaCalle.setAttribute("position", new THREE.Float32BufferAttribute(calle, 3));
    geometriaCalle.setIndex(indicesCalle);
    geometriaCalle.computeVertexNormals();
    if ((geometriaCalle.getAttribute("normal").getY(0) ?? 1) < 0) geometriaCalle.setIndex([...indicesCalle].reverse());
    geometriaCalle.computeVertexNormals();
    lote.pieza(geometriaCalle, 0, ALTURA_SUELO.calle, 0, 0x8f8d88, { material: "calle" });
    for (let i = 0; i < borde.length; i += 3) {
        lote.en(borde[i], ALTURA_SUELO.pintura, borde[i + 1], -borde[i + 2], () => plano(lote, -0.8, 0.8, -0.06, 0.06, 0, 0xe9e7df, "pintura"));
    }
    for (const s of [sParadaDe("ingreso") - 16, sParadaDe("calado") + 30, sParadaDe("volcadora") + 25, sParadaDe("tara") - 14]) {
        muestrearTrazado(trazado, s, punto);
        lote.en(punto.x, ALTURA_SUELO.pintura, punto.z, -punto.rumbo, () => {
            plano(lote, 0, 1.1, -0.11, 0.11, 0, BLANCO, "pintura");
            const punta = new THREE.Shape([new THREE.Vector2(1.1, -0.5), new THREE.Vector2(1.1, 0.5), new THREE.Vector2(2.2, 0)]);
            lote.pieza(new THREE.ShapeGeometry(punta), 0, 0, 0, BLANCO, { material: "pintura", rx: -Math.PI / 2 });
        });
    }
    cartel(lote, atlas, ["PLANTA DE ACOPIO", "INGRESO DE CAMIONES"], 7, 2, 76, 2.2, -9.2, 0.35);

    // Administración, camioneta, mástil con la bandera y luminarias.
    lote.en(28, 0, -24, 0, () => {
        lote.caja(16, 3.4, 9, 0, 1.7, 0, BLANCO);
        lote.caja(17, 0.3, 10, 0, 3.55, 0, 0x5d6266);
        lote.caja(13, 1.1, 0.06, 0, 2.0, 4.52, VIDRIO);
        lote.caja(1.1, 2.2, 0.07, 6.6, 1.1, 4.52, 0x6d4c34);
        lote.caja(16.4, 0.5, 0.2, 0, 0.25, 4.55, 0x8f8b82);
    });
    cartel(lote, atlas, ["ADMINISTRACIÓN"], 4.4, 0.6, 28, 2.72, -19.42, 0, "blanco", false);
    lote.en(14, 0, -31, 0.25, () => {
        lote.caja(5.2, 0.85, 1.95, 0, 0.85, 0, 0xe9e8e2);
        lote.caja(2.3, 0.75, 1.85, 0.75, 1.65, 0, 0xe9e8e2);
        lote.caja(2.2, 0.6, 1.9, 0.75, 1.68, 0, VIDRIO, { sz: 1.02 });
        lote.caja(2.4, 0.4, 1.95, -1.4, 1.45, 0, 0xe9e8e2);
        [1.7, -1.6].forEach((x) => [0.9, -0.9].forEach((z) => lote.cilindro(0.38, 0.28, x, 0.38, z, 0x18191b, { rx: Math.PI / 2, segmentos: 12 })));
    });
    lote.cilindro(0.08, 11, 17, 5.5, -16, GALVANIZADO, { segmentos: 8 });
    const bandera = atlas.dibujo(48, 1.6, (ctx, ancho, alto) => {
            ctx.fillStyle = "#74acdf";
            ctx.fillRect(0, 0, ancho, alto);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, alto / 3, ancho, alto / 3);
            ctx.fillStyle = "#f6b40e";
            ctx.beginPath();
            ctx.arc(ancho / 2, alto / 2, alto / 9, 0, Math.PI * 2);
            ctx.fill();
        }, 2.4, 1.5);
    lote.pieza(bandera.geometria, 18.3, 10.1, -16, 0xffffff, { material: bandera.material });
    lote.pieza(new THREE.PlaneGeometry(2.4, 1.5), 18.3, 10.1, -16.01, 0xd9dde0, { ry: Math.PI });
    for (const [x, z] of [[44, -50], [46, -72], [8, -68], [-14, -64], [-38, -58], [-38, -24], [62, -14], [-60, -12], [0, -118], [30, -118]]) {
        lote.cilindro(0.11, 10, x, 5, z, GALVANIZADO, { segmentos: 6, radioAbajo: 0.16 });
        lote.caja(1.6, 0.1, 0.12, x + 0.7, 9.95, z, GALVANIZADO);
        lote.caja(0.7, 0.14, 0.4, x + 1.4, 9.86, z, 0x3a3f42);
        lote.caja(0.6, 0.03, 0.32, x + 1.4, 9.78, z, 0xfff1c2, { material: "luz" });
    }
    [-200, -206].forEach((x) => {
        lote.cilindro(1.4, 70, x, 0.7, -80, 0xf1f0ea, { rx: Math.PI / 2, sx: 1.1, segmentos: 14 });
        lote.esfera(1.4, x, 0.7, -45, 0xf1f0ea, { sz: 1.4, sx: 1.1, segmentos: 10 });
        lote.esfera(1.4, x, 0.7, -115, 0xf1f0ea, { sz: 1.4, sx: 1.1, segmentos: 10 });
    });

    const actualizaciones: ((entrada: EntradaPlanta) => void)[] = [];

    // 1. Ingreso: el lector del QR del lado del chofer, a la altura de la ventanilla; en la revisión manual, una persona con los papeles.
    {
        const clave: ClaveEstacion = "ingreso";
        const indice = indiceDe(clave);
        const ventanilla = -EQUIPO.ventanilla;
        const lectorZ = -2.03;
        const altoCabezal = ALTO_VENTANILLA;
        enEstacion(clave, () => {
            dibujarDelantal(lote, -20, 4, 8.4, 0);
            lote.caja(0.16, altoCabezal - 0.28, 0.16, ventanilla, (altoCabezal - 0.28) / 2, lectorZ, ACERO_OSCURO);
            lote.caja(0.34, 0.5, 0.3, ventanilla, 0.25, lectorZ, 0x8a9095);
            lote.en(ventanilla, 0, lectorZ, GIRO_LECTOR, () => {
                lote.caja(0.46, 0.56, 0.36, 0, altoCabezal, 0, 0x2b3034);
                lote.caja(0.56, 0.06, 0.5, 0, altoCabezal + 0.31, 0.08, 0x2b3034, { rx: 0.18 });
                lote.caja(0.36, 0.3, 0.02, 0, altoCabezal + 0.04, 0.185, 0x0c1216);
                lote.caja(0.44, 0.26, 0.12, 0, altoCabezal - 0.42, 0.11, 0x2b3034);
                cartel(lote, atlas, ["ACERCÁ TU QR"], 0.62, 0.17, 0, altoCabezal + 0.36, 0.06, 0, "blanco", false);
            });
            lote.cilindro(0.15, 1.0, ventanilla + 0.9, 0.5, lectorZ + 0.08, AMARILLO, { segmentos: 10 });
            lote.cilindro(0.15, 1.0, ventanilla - 0.9, 0.5, lectorZ + 0.08, AMARILLO, { segmentos: 10 });
            lote.caja(0.3, 1.0, 0.3, 1.5, 0.5, 2.45, AMARILLO);
            // El semáforo va del lado de la barrera: del lado del chofer taparía el lector en la toma.
            lote.cilindro(0.07, 3.5, SEMAFORO.x, 1.75, SEMAFORO.z, ACERO_OSCURO, { segmentos: 6 });
            lote.caja(0.3, 0.75, 0.32, SEMAFORO.x, 3.3, SEMAFORO.z, 0x1c1e20);
            lote.caja(0.04, 0.2, 0.32, SEMAFORO.x - 0.17, 3.72, SEMAFORO.z, 0x1c1e20, { rz: 0.4 });
            lote.en(-3.5, 0, 6.6, 0, () => {
                lote.caja(2.8, 2.5, 2.8, 0, 1.25, 0, BLANCO);
                lote.caja(2.82, 0.9, 2.82, 0, 1.7, 0, VIDRIO, { sx: 1.002 });
                lote.caja(3.4, 0.2, 3.4, 0, 2.6, 0, 0x0f6b3f);
                lote.caja(0.9, 2.0, 0.06, 0.6, 1.0, -1.42, 0x6d4c34);
            });
            dibujarPersona(lote, -3.0, 0, 5.0, -2.2);
            [-4.6, 4.6].forEach((z) => lote.caja(0.3, 6.7, 0.3, -4.5, 3.35, z, ACERO));
            lote.caja(0.4, 0.45, 9.6, -4.5, 6.6, 0, ACERO);
        });
        const pose = poseDe(clave);
        lote.en(pose.x, 0, pose.z, -pose.rumbo, () => {
            cartel(lote, atlas, ["INGRESO CON TURNO"], 6.4, 1.25, -4.68, 5.15, 0, -Math.PI / 2, "ruta", false);
            cartel(lote, atlas, ["INGRESO CON TURNO"], 6.4, 1.25, -4.32, 5.15, 0, Math.PI / 2, "ruta", false);
            cartel(lote, atlas, ["SÓLO CON TURNO"], 2.4, 0.6, -24, 1.6, -7.2, -Math.PI / 2 + 0.5, "amarillo");
        });

        const grupo = marco(clave);
        // Todo lo que muestra el estado vive en el cabezal girado: no queda ningún texto mirando hacia atrás.
        const cabezal = new THREE.Group();
        cabezal.position.set(ventanilla, 0, lectorZ);
        cabezal.rotation.y = GIRO_LECTOR;
        grupo.add(cabezal);
        const anilloMaterial = recursos.material(new THREE.MeshBasicMaterial({ color: 0x9fd3ff, toneMapped: false }));
        const loteAnillo = crearLote();
        loteAnillo.pieza(new THREE.TorusGeometry(0.135, 0.018, 6, 28), 0, altoCabezal + 0.04, 0.205, 0xffffff, { material: "anillo" });
        loteAnillo.caja(0.5, 0.05, 0.4, 0, altoCabezal + 0.2, 0, 0xffffff, { material: "anillo" });
        loteAnillo.construir(cabezal, { ...paleta, materiales: { anillo: anilloMaterial } }, recursos);
        const visor = pantalla(256, 128);
        const pantallaLector = new THREE.Mesh(recursos.geometria(new THREE.PlaneGeometry(0.4, 0.2)), visor.material);
        pantallaLector.position.set(0, altoCabezal - 0.42, 0.176);
        cabezal.add(pantallaLector);
        const frenteLector = { x: ventanilla + Math.sin(GIRO_LECTOR) * 0.2, z: lectorZ + Math.cos(GIRO_LECTOR) * 0.2 };
        // El celular termina de frente al cabezal, a un palmo: el haz del lector va derecho al QR.
        const frenteTelefono = { x: frenteLector.x + Math.sin(GIRO_LECTOR) * 0.42, z: frenteLector.z + Math.cos(GIRO_LECTOR) * 0.42 };

        const qr = lienzo(128, 128);
        const texturaCodigo = texturaDeLienzo(recursos, qr.canvas);
        texturaQr(qr.ctx, "sorgo");
        const telefono = new THREE.Group();
        // Un poco más grande que un celular real: a la distancia de la toma tiene que leerse el QR.
        telefono.scale.setScalar(1.4);
        dinamico(telefono, (local) => {
            local.caja(0.08, 0.16, 0.012, 0, 0, 0, 0x15171a);
            local.caja(0.09, 0.11, 0.09, 0, -0.1, 0.06, 0x2d4a73);
            local.cilindro(0.045, 0.55, 0, -0.1, 0.36, 0x2d4a73, { rx: Math.PI / 2, segmentos: 6 });
        });
        const codigo = new THREE.Mesh(
            recursos.geometria(new THREE.PlaneGeometry(0.068, 0.068)),
            recursos.material(new THREE.MeshBasicMaterial({ map: texturaCodigo, toneMapped: false }))
        );
        codigo.position.set(0, 0.02, -0.0065);
        codigo.rotation.y = Math.PI;
        telefono.add(codigo);
        const linea = new THREE.Mesh(
            recursos.geometria(new THREE.PlaneGeometry(0.075, 0.004)),
            recursos.material(new THREE.MeshBasicMaterial({ color: 0x35ff7a, toneMapped: false }))
        );
        linea.position.set(0, 0.02, -0.008);
        linea.rotation.y = Math.PI;
        telefono.add(linea);
        const haz = new THREE.Mesh(
            recursos.geometria(new THREE.PlaneGeometry(1, 1)),
            recursos.material(new THREE.MeshBasicMaterial({ color: 0x35ff7a, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))
        );
        grupo.add(telefono, haz);

        const revision = new THREE.Group();
        revision.visible = false;
        dinamico(revision, (local) => {
            dibujarPersona(local, -2.2, 0, -2.55, -Math.PI / 2 + 0.25, 0xf07a1e);
            local.en(-2.2, 0, -2.55, -Math.PI / 2 + 0.25, () => {
                local.caja(0.02, 0.32, 0.24, 0.3, 1.2, 0, 0x8a6a45, { rz: 0.5 });
                local.caja(0.022, 0.26, 0.2, 0.305, 1.21, 0, BLANCO, { rz: 0.5 });
            });
            local.en(PIZARRA.x, 0, PIZARRA.z, PIZARRA.rotY, () => {
                [-0.5, 0.5].forEach((x) => local.caja(0.06, 2.3, 0.06, x, 1.15, -0.07, ACERO_OSCURO));
                local.caja(PIZARRA.ancho + 0.1, PIZARRA.alto + 0.1, 0.05, 0, 1.45, -0.03, 0x3a3f42);
            });
        });
        const pizarra = pantalla(256, 320);
        const tablaPizarra = new THREE.Mesh(recursos.geometria(new THREE.PlaneGeometry(PIZARRA.ancho, PIZARRA.alto)), pizarra.material);
        const soportePizarra = new THREE.Group();
        soportePizarra.position.set(PIZARRA.x, 0, PIZARRA.z);
        soportePizarra.rotation.y = PIZARRA.rotY;
        tablaPizarra.position.set(0, 1.45, 0.003);
        soportePizarra.add(tablaPizarra);
        revision.add(soportePizarra);
        grupo.add(revision);

        const brazo = new THREE.Group();
        brazo.position.set(1.5, 1.08, 2.45);
        dinamico(brazo, dibujarBarrera);
        grupo.add(brazo);
        const apagado = recursos.material(new THREE.MeshBasicMaterial({ color: 0x2a2c2e }));
        const rojo = recursos.material(new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false }));
        const verde = recursos.material(new THREE.MeshBasicMaterial({ color: 0x2bff6a, toneMapped: false }));
        const lampara = recursos.geometria(new THREE.SphereGeometry(0.095, 10, 8));
        const luzRoja = new THREE.Mesh(lampara, rojo);
        luzRoja.position.set(SEMAFORO.x - 0.17, 3.5, SEMAFORO.z);
        const luzVerde = new THREE.Mesh(lampara, apagado);
        luzVerde.position.set(SEMAFORO.x - 0.17, 3.1, SEMAFORO.z);
        grupo.add(luzRoja, luzVerde);

        const barrera = { valor: 0, velocidad: 0 };
        const sBarrera = sParadaDe(clave) + 1.5;
        const papelesRevisados = INICIO_PAPELES + PAPELES.length * SEGUNDOS_POR_PAPEL;
        let ultimoId = -1;
        let estadoVisor: EstadoLector | null = null;
        let turnoVisor: Turno | null = null;
        let revisadosMostrados = -1;
        reiniciosVisor.push(() => {
            estadoVisor = null;
            revisadosMostrados = -1;
        });
        actualizaciones.push(({ camiones, dt, tiempo, turnoDe, ingreso, retenerIngreso }) => {
            const camion = camionEn(camiones, indice);
            const t = camion ? camion.t : -1;
            const conQr = ingreso === "qr";
            revision.visible = ingreso === "manual";
            if (revision.visible) {
                const revisados = camion ? Math.max(0, Math.min(PAPELES.length, Math.floor((t - INICIO_PAPELES) / SEGUNDOS_POR_PAPEL))) : 0;
                if (revisados !== revisadosMostrados) {
                    revisadosMostrados = revisados;
                    dibujarPizarra(pizarra, revisados);
                }
            }
            if (camion && conQr && camion.id !== ultimoId) {
                ultimoId = camion.id;
                texturaQr(qr.ctx, turnoDe(camion.id)?.qrToken ?? String(camion.id));
                texturaCodigo.needsUpdate = true;
            }
            const afuera = camion && conQr
                ? Math.min(
                      THREE.MathUtils.smoothstep(t, FASES_INGRESO.telefonoAfuera, FASES_INGRESO.telefonoAfuera + 0.45),
                      1 - THREE.MathUtils.smoothstep(t, FASES_INGRESO.telefonoAdentro, FASES_INGRESO.telefonoAdentro + 0.45)
                  )
                : 0;
            telefono.visible = afuera > 0.01;
            telefono.position.set(
                ventanilla + 0.15 + (frenteTelefono.x - ventanilla - 0.15) * afuera,
                ALTO_VENTANILLA + 0.02,
                -1.08 + (frenteTelefono.z + 1.08) * afuera
            );
            telefono.rotation.y = GIRO_LECTOR * afuera;
            const escaneando = conQr && camion !== null && t >= FASES_INGRESO.escaneoDesde && t < FASES_INGRESO.escaneoHasta;
            const validado = conQr && camion !== null && t >= FASES_INGRESO.escaneoHasta;
            linea.visible = escaneando;
            haz.visible = escaneando;
            if (escaneando) {
                const barrido = 0.5 - 0.5 * Math.cos(((t - FASES_INGRESO.escaneoDesde) / 0.6) * Math.PI * 2);
                linea.position.y = 0.02 + 0.03 - barrido * 0.06;
                const dx = telefono.position.x - frenteLector.x;
                const dz = telefono.position.z - frenteLector.z;
                haz.position.set(frenteLector.x + dx / 2, ALTO_VENTANILLA + 0.03, frenteLector.z + dz / 2);
                haz.rotation.set(0, Math.atan2(-dz, dx), 0);
                haz.scale.set(Math.hypot(dx, dz), 0.07, 1);
            }
            const estadoLector: EstadoLector = ingreso === "qr" ? (escaneando ? "leyendo" : "espera") : ingreso;
            anilloMaterial.color.setHex(
                validado ? 0x2bff6a : escaneando ? (Math.sin(tiempo * 18) > 0 ? 0xffb21c : 0x7a5a10) : ANILLO_LECTOR[estadoLector]
            );
            const turno = validado && camion ? turnoDe(camion.id) : null;
            if (estadoLector !== estadoVisor || turno !== turnoVisor) {
                estadoVisor = estadoLector;
                turnoVisor = turno;
                dibujarLector(visor, turno, estadoLector);
            }
            const sinQrAbre = !retenerIngreso && t >= (ingreso === "manual" ? papelesRevisados : 0.2);
            const pasa = camion !== null && (conQr ? t >= FASES_INGRESO.barrera : sinQrAbre);
            luzRoja.material = pasa ? apagado : rojo;
            luzVerde.material = pasa ? verde : apagado;
            const abierta = pasa || hayEquipoSobre(camiones, sBarrera);
            resorte(barrera, abierta ? 1.42 : 0, dt, 55, 6.5);
            brazo.rotation.x = barrera.valor;
        });
    }

    // 2. Calado: casilla elevada, calador de dos tramos y laboratorio.
    {
        const clave: ClaveEstacion = "calado";
        const indice = indiceDe(clave);
        const columna = { x: -8.2, z: 4.6 };
        const alturaBrazo = 7.6;
        const tramo1 = 4.7;
        const tramo2 = 4.4;
        enEstacion(clave, () => {
            dibujarDelantal(lote, -19, 3, 8.4, 0);
            lote.caja(0.55, alturaBrazo, 0.55, columna.x, alturaBrazo / 2, columna.z, AMARILLO);
            lote.caja(1.2, 0.5, 1.2, columna.x, 0.25, columna.z, CONCRETO);
            lote.caja(0.9, 0.9, 0.7, columna.x, 1.4, columna.z + 0.6, 0x4b5257);
            lote.en(-11, 0, 9.4, 0, () => {
                [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([x, z]) => lote.caja(0.22, 4.2, 0.22, x, 2.1, z, ACERO_OSCURO));
                lote.barra({ x: -1.6, y: 0.3, z: -1.6 }, { x: 1.6, y: 3.9, z: -1.6 }, 0.1, ACERO_OSCURO);
                lote.barra({ x: 1.6, y: 0.3, z: -1.6 }, { x: -1.6, y: 3.9, z: -1.6 }, 0.1, ACERO_OSCURO);
                lote.caja(4, 0.18, 4, 0, 4.2, 0, ACERO);
                lote.caja(2.6, 2.4, 2.4, 0.3, 5.5, 0.4, BLANCO);
                lote.caja(2.62, 1.0, 2.42, 0.3, 5.9, 0.4, VIDRIO, { sx: 1.004 });
                lote.caja(3.0, 0.18, 2.8, 0.3, 6.8, 0.4, 0x0f6b3f);
                dibujarBaranda(lote, -2, -2, 2, -2, 4.3);
                dibujarBaranda(lote, -2, -2, -2, 2, 4.3);
                for (let paso = 0; paso < 12; paso += 1) lote.caja(0.9, 0.06, 0.28, 2.7, 0.35 * paso + 0.3, -1.8 + paso * 0.3 - 3.2, ACERO);
                lote.barra({ x: 2.25, y: 0, z: -5.3 }, { x: 2.25, y: 4.2, z: -1.7 }, 0.1, ACERO_OSCURO);
                lote.barra({ x: 3.15, y: 0, z: -5.3 }, { x: 3.15, y: 4.2, z: -1.7 }, 0.1, ACERO_OSCURO);
                lote.barra({ x: 3.15, y: 1.0, z: -5.3 }, { x: 3.15, y: 5.2, z: -1.7 }, 0.05, AMARILLO);
            });
            dibujarPersona(lote, -12.4, 4.3, 7.9, -0.6);
            lote.en(-4, 0, 14.5, 0, () => {
                lote.caja(5, 2.9, 3.4, 0, 1.45, 0, BLANCO);
                lote.caja(5.4, 0.2, 3.8, 0, 3.0, 0, 0x5d6266);
                lote.caja(1.8, 0.8, 0.05, -1, 1.8, -1.72, VIDRIO);
                lote.caja(0.9, 2.0, 0.05, 1.5, 1.0, -1.72, 0x6d4c34);
            });
            lote.barra({ x: columna.x, y: 6.8, z: columna.z + 0.3 }, { x: columna.x, y: 3.4, z: columna.z + 4 }, 0.12, 0xb8bcc0);
            lote.barra({ x: columna.x, y: 3.4, z: columna.z + 4 }, { x: -5, y: 2.6, z: 12.8 }, 0.12, 0xb8bcc0);
        });
        const pose = poseDe(clave);
        lote.en(pose.x, 0, pose.z, -pose.rumbo, () => {
            cartel(lote, atlas, ["LABORATORIO"], 3, 0.5, -4, 2.3, 12.74, Math.PI, "blanco", false);
            cartel(lote, atlas, ["CALADO"], 3.2, 1.0, 2.5, 2.4, -5.4, Math.PI + 0.6);
        });

        const grupo = marco(clave);
        const base = new THREE.Group();
        base.position.set(columna.x, alturaBrazo, columna.z);
        const brazo1 = new THREE.Group();
        const brazo2 = new THREE.Group();
        brazo2.position.x = tramo1;
        const sonda = new THREE.Group();
        sonda.position.x = tramo2;
        dinamico(brazo1, (local) => {
            local.caja(tramo1 + 0.4, 0.45, 0.4, tramo1 / 2, 0.15, 0, AMARILLO);
            local.cilindro(0.35, 0.5, 0, 0.1, 0, ACERO_OSCURO, { segmentos: 12 });
        });
        dinamico(brazo2, (local) => {
            local.caja(tramo2 + 0.3, 0.35, 0.32, tramo2 / 2, -0.25, 0, AMARILLO);
            local.cilindro(0.28, 0.45, 0, -0.1, 0, ACERO_OSCURO, { segmentos: 12 });
            local.caja(0.5, 0.7, 0.5, tramo2, -0.35, 0, ACERO_OSCURO);
        });
        const lanza = new THREE.Group();
        dinamico(lanza, (local) => {
            local.cilindro(0.06, 3.4, 0, -1.7, 0, 0xc9ced2, { segmentos: 8 });
            local.cilindro(0.09, 0.3, 0, -3.45, 0, 0x8a8f94, { segmentos: 8, radioAbajo: 0.02 });
        });
        sonda.add(lanza);
        brazo2.add(sonda);
        brazo1.add(brazo2);
        base.add(brazo1);
        grupo.add(base);

        const reposo = { x: -3.2, z: 4.6 };
        const muestras = [reposo, { x: -6.2, z: 0.4 }, { x: -10.2, z: -0.5 }, { x: -13.8, z: 0.5 }, reposo];
        const objetivo = { x: reposo.x, z: reposo.z };
        function apuntar(x: number, z: number): void {
            const dx = x - columna.x;
            const dz = z - columna.z;
            const distancia = Math.min(tramo1 + tramo2 - 0.05, Math.max(Math.abs(tramo1 - tramo2) + 0.05, Math.hypot(dx, dz)));
            const rumbo = Math.atan2(dz, dx);
            const codo = Math.acos((tramo1 * tramo1 + distancia * distancia - tramo2 * tramo2) / (2 * tramo1 * distancia));
            const angulo1 = rumbo + codo;
            const codoX = columna.x + Math.cos(angulo1) * tramo1;
            const codoZ = columna.z + Math.sin(angulo1) * tramo1;
            const angulo2 = Math.atan2(z - codoZ, x - codoX);
            brazo1.rotation.y = -angulo1;
            brazo2.rotation.y = -(angulo2 - angulo1);
        }
        actualizaciones.push(({ camiones }) => {
            const camion = camionEn(camiones, indice);
            const t = camion ? camion.t : 0;
            const tramo = camion ? Math.min(3, Math.floor(Math.max(0, t - 0.2) / 2)) : 3;
            const local = camion ? Math.max(0, t - 0.2) - tramo * 2 : 2;
            const viaje = THREE.MathUtils.smoothstep(local, 0, 0.9);
            const desdePunto = muestras[tramo];
            const hastaPunto = muestras[tramo + 1];
            objetivo.x = desdePunto.x + (hastaPunto.x - desdePunto.x) * viaje;
            objetivo.z = desdePunto.z + (hastaPunto.z - desdePunto.z) * viaje;
            apuntar(objetivo.x, objetivo.z);
            const bajando = tramo < 3 && local > 1.0 ? Math.sin(Math.min(1, (local - 1.0) / 0.95) * Math.PI) : 0;
            const carga = camion ? camion.carga : 0;
            lanza.position.y = -bajando * (2.3 + 0.2 * carga);
        });
    }

    // 3 y 5. Balanzas: plataforma elevada con rampas, cabina del balancero y visor grande hacia la cámara.
    const hundimientos = new Map<number, { valor: number; velocidad: number }>();
    const tramosElevados: { desde: number; hasta: number }[] = [];
    function balanza(clave: ClaveEstacion, rotulo: "BRUTO" | "TARA", nombre: string): void {
        const indice = indiceDe(clave);
        const inicio = -LARGO_EQUIPO - 1.4;
        const fin = 1.6;
        tramosElevados.push({ desde: sParadaDe(clave) + inicio, hasta: sParadaDe(clave) + fin });
        enEstacion(clave, () => {
            dibujarDelantal(lote, inicio - 6, fin + 5, 9, 0);
            lote.caja(fin - inicio + 0.6, 0.32, 4.4, (inicio + fin) / 2, 0.12, 0, CONCRETO);
            [inicio - 1.4, fin + 1.4].forEach((x, lado) => lote.caja(2.8, 0.12, 3.6, x, 0.15, 0, 0x6c7176, { rz: lado === 0 ? 0.1 : -0.1 }));
            // Cabina con abertura y vidrio: el balancero se ve sentado detrás.
            lote.en(-8, 0, 7, 0, () => {
                lote.caja(5, 3.1, 0.15, 0, 1.55, 1.62, BLANCO);
                [-2.45, 2.45].forEach((x) => lote.caja(0.15, 3.1, 3.4, x, 1.55, 0, BLANCO));
                lote.caja(5, 1.25, 0.15, 0, 0.62, -1.62, BLANCO);
                lote.caja(5, 0.5, 0.15, 0, 2.85, -1.62, BLANCO);
                lote.caja(4.9, 0.08, 3.3, 0, 0.04, 0, 0x6a6660);
                lote.caja(5.6, 0.22, 4, 0, 3.2, 0, 0x5d6266);
                lote.caja(3.6, 0.08, 0.8, 0, 1.0, -1.1, 0x5b6166);
                lote.caja(4.9, 1.35, 0.03, 0, 1.92, -1.62, 0xa9c3d3, { material: "cristal" });
            });
            dibujarPersona(lote, -8.4, 0.05, 6.4, Math.PI / 2, 0xf07a1e, true);
            lote.caja(0.6, 0.5, 0.6, -8.4, 0.25, 6.6, 0x34393d);
            lote.en(VISOR.x, 0, VISOR.z, VISOR.rotY, () => {
                [-1.4, 1.4].forEach((x) => lote.caja(0.18, 5.2, 0.18, x, 2.6, -0.2, ACERO_OSCURO));
                lote.caja(VISOR.ancho + 0.3, VISOR.alto + 0.3, 0.3, 0, VISOR.y, -0.16, 0x1c1e20);
            });
            [-1, 1].forEach((lado) => [inicio, fin].forEach((x) => lote.cilindro(0.16, 1.1, x + (x === inicio ? -0.3 : 0.3), 0.55, lado * 2.6, AMARILLO, { segmentos: 8 })));
        });
        const pose = poseDe(clave);
        lote.en(pose.x, 0, pose.z, -pose.rumbo, () => {
            lote.en(VISOR.x, 0, VISOR.z, VISOR.rotY, () => cartel(lote, atlas, [nombre], 4.4, 0.62, 0, VISOR.y + VISOR.alto / 2 + 0.15, 0, 0, "ruta", false));
        });
        const grupo = marco(clave);
        const plataforma = new THREE.Group();
        dinamico(plataforma, (local) => {
            local.caja(fin - inicio, 0.12, 3.6, (inicio + fin) / 2, 0.3, 0, 0x6c7176);
            for (let x = inicio + 0.6; x < fin; x += 1.2) local.caja(0.06, 0.02, 3.5, x, 0.37, 0, 0x5a5f64);
            [-1, 1].forEach((lado) => {
                for (let x = inicio + 0.4; x <= fin; x += 2.4) local.caja(0.1, 0.8, 0.1, x, 0.7, lado * 1.95, AMARILLO);
                local.caja(fin - inicio, 0.1, 0.1, (inicio + fin) / 2, 1.1, lado * 1.95, AMARILLO);
                local.caja(fin - inicio, 0.08, 0.08, (inicio + fin) / 2, 0.7, lado * 1.95, AMARILLO);
            });
            local.caja(0.3, 0.02, 3.4, 0.5, 0.37, 0, BLANCO);
        });
        grupo.add(plataforma);
        const visor = pantalla(512, 256);
        const tablero = new THREE.Mesh(recursos.geometria(new THREE.PlaneGeometry(VISOR.ancho, VISOR.alto)), visor.material);
        tablero.position.set(VISOR.x + Math.sin(VISOR.rotY) * 0.01, VISOR.y, VISOR.z + Math.cos(VISOR.rotY) * 0.01);
        tablero.rotation.y = VISOR.rotY;
        grupo.add(tablero);
        const hundimiento = { valor: 0, velocidad: 0 };
        hundimientos.set(indice, hundimiento);
        let pesoVisor = -1;
        let netoVisor = -2;
        reiniciosVisor.push(() => {
            pesoVisor = -1;
        });
        actualizaciones.push(({ camiones, dt }) => {
            const camion = camionEn(camiones, indice);
            resorte(hundimiento, camion ? -0.045 : 0, dt, 140, 5);
            plataforma.position.y = hundimiento.valor;
            const t = camion ? camion.t : -1;
            const peso = camion ? pesoMostrado(rotulo === "BRUTO" ? PESOS.bruto : PESOS.tara, t) : 0;
            const neto = rotulo === "TARA" && camion && t >= FASES_TARA.neto ? PESOS.neto : -1;
            if (peso === pesoVisor && neto === netoVisor) return;
            pesoVisor = peso;
            netoVisor = neto;
            const filas: [string, string, string][] = [[rotulo, formatoPeso(peso), "#ffcf3a"]];
            if (rotulo === "TARA") filas.push(["NETO", neto >= 0 ? formatoPeso(neto) : "—", "#3dff86"]);
            dibujarVisor(visor.ctx, visor.ancho, visor.alto, filas);
            visor.subir();
        });
    }
    balanza("balanza", "BRUTO", "BALANZA DE ENTRADA");
    balanza("tara", "TARA", "BALANZA DE SALIDA");

    // 4. Plataforma volcadora: todo el camión se inclina con la plataforma, bisagra atrás y fosa detrás de la bisagra.
    const poseVolcadora = poseDe("volcadora");
    const marcoVolcadora = new THREE.Matrix4().makeRotationY(-poseVolcadora.rumbo).setPosition(poseVolcadora.x, 0, poseVolcadora.z);
    const marcoInverso = marcoVolcadora.clone().invert();
    const giroBisagra = new THREE.Matrix4();
    const traslado = new THREE.Matrix4();
    const fosa = new THREE.Vector3(BISAGRA_X - 2.2, 0.05, 0).applyMatrix4(marcoVolcadora);
    {
        const clave: ClaveEstacion = "volcadora";
        const indice = indiceDe(clave);
        enEstacion(clave, () => {
            dibujarDelantal(lote, BISAGRA_X - 12, 6, 11, 0);
            plano(lote, BISAGRA_X, BISAGRA_X + LARGO_PLATAFORMA + 0.2, -2.2, 2.2, ALTURA_SUELO.pintura, 0x16181a, "pintura");
            plano(lote, BISAGRA_X - 4.4, BISAGRA_X, -2.3, 2.3, ALTURA_SUELO.pintura, 0x121314, "pintura");
            for (let x = BISAGRA_X - 4.3; x < BISAGRA_X - 0.1; x += 0.22) lote.caja(0.06, 0.06, 4.4, x, 0.1, 0, 0x5d6368);
            [-2.3, 2.3].forEach((z) => lote.caja(4.6, 0.12, 0.2, BISAGRA_X - 2.2, 0.1, z, AMARILLO));
            const columnas = [-22, -13, -4, 5].map((x) => x + BISAGRA_X + 16);
            columnas.forEach((x) => {
                [-7.2, 7.2].forEach((z) => {
                    lote.caja(0.55, ALTO_NAVE, 0.45, x, ALTO_NAVE / 2, z, ACERO);
                    lote.caja(1.1, 0.4, 1.1, x, 0.2, z, CONCRETO);
                });
                lote.caja(0.5, 0.6, 14.9, x, ALTO_NAVE + 0.1, 0, ACERO_OSCURO);
                [-1, 1].forEach((lado) => {
                    lote.barra({ x, y: ALTO_NAVE + 0.4, z: lado * 7.6 }, { x, y: ALTO_NAVE + 3.6, z: 0 }, 0.3, ACERO_OSCURO);
                    lote.barra({ x, y: ALTO_NAVE + 0.4, z: lado * 3.6 }, { x, y: ALTO_NAVE + 1.9, z: lado * 3.6 }, 0.15, ACERO_OSCURO);
                });
            });
            const largoNave = columnas[columnas.length - 1] - columnas[0] + 2;
            const centroNave = (columnas[0] + columnas[columnas.length - 1]) / 2;
            [-1, 1].forEach((lado) => {
                lote.caja(largoNave, 0.12, 8.4, centroNave, ALTO_NAVE + 2.1, lado * 3.9, 0xbac1c4, { rx: lado * -0.42 });
                lote.caja(largoNave, 0.5, 0.35, centroNave, ALTO_NAVE, lado * 7.2, ACERO_OSCURO);
            });
            // Cruces de San Andrés sólo del lado de los silos: del lado de la cámara taparían el vuelco.
            for (let i = 0; i < columnas.length - 1; i += 1) {
                lote.barra({ x: columnas[i], y: 1, z: 7.2 }, { x: columnas[i + 1], y: ALTO_NAVE - 0.5, z: 7.2 }, 0.14, ACERO_OSCURO);
                lote.barra({ x: columnas[i + 1], y: 1, z: 7.2 }, { x: columnas[i], y: ALTO_NAVE - 0.5, z: 7.2 }, 0.14, ACERO_OSCURO);
            }
            for (let x = columnas[0]; x <= columnas[columnas.length - 1]; x += 3) lote.caja(0.14, 0.2, 15.8, x, ALTO_NAVE + 1.7, 0, ACERO_OSCURO);
            lote.en(BISAGRA_X - 5.5, 0, -5.4, 0, () => {
                lote.caja(0.9, 1.3, 0.6, 0, 0.65, 0, 0xd8dcdc);
                lote.caja(0.7, 0.4, 0.05, 0, 1.05, -0.32, 0x22282c);
                lote.caja(0.08, 0.08, 0.06, -0.2, 0.75, -0.33, 0x2bff6a, { material: "luz" });
                lote.caja(0.08, 0.08, 0.06, 0.2, 0.75, -0.33, 0xff3020, { material: "luz" });
            });
            dibujarPersona(lote, BISAGRA_X - 4.6, 0, -5.9, Math.PI / 2 + 0.4, 0xf07a1e);
        });
        lote.en(poseVolcadora.x, 0, poseVolcadora.z, -poseVolcadora.rumbo, () => {
            cartel(lote, atlas, ["PLATAFORMA VOLCADORA"], 9, 1.4, BISAGRA_X + 8, ALTO_NAVE - 2.2, -7.5, Math.PI, "ruta", false);
            cartel(lote, atlas, ["DESCARGA"], 3, 0.9, BISAGRA_X - 9, 2.3, -5.2, -Math.PI / 2 - 0.4);
        });
        const grupo = marco(clave);
        const plataforma = new THREE.Group();
        plataforma.position.set(BISAGRA_X, 0, 0);
        dinamico(plataforma, (local) => {
            local.caja(LARGO_PLATAFORMA, 0.36, 3.9, LARGO_PLATAFORMA / 2, -0.13, 0, 0x6f757a);
            for (let x = 0.5; x < LARGO_PLATAFORMA; x += 0.9) local.caja(0.05, 0.02, 3.6, x, 0.06, 0, 0x5d6368);
            [-1, 1].forEach((lado) => {
                local.caja(LARGO_PLATAFORMA, 0.28, 0.16, LARGO_PLATAFORMA / 2, 0.18, lado * 1.98, AMARILLO);
                for (let x = 0.3; x < LARGO_PLATAFORMA; x += 1.2) local.caja(0.5, 0.29, 0.17, x, 0.18, lado * 1.98, 0x1d1f21);
                local.caja(LARGO_PLATAFORMA - 1, 0.8, 0.35, LARGO_PLATAFORMA / 2, -0.75, lado * 1.2, ACERO_OSCURO);
            });
            local.caja(0.3, 0.02, 3.4, LARGO_PLATAFORMA - 1.3, 0.07, 0, AMARILLO);
            local.cilindro(0.25, 3.9, 0, -0.12, 0, ACERO_OSCURO, { rx: Math.PI / 2, segmentos: 10 });
        });
        const calzas = new THREE.Group();
        const ejeTrasero = EQUIPO.ejeTractor - EQUIPO.quintaRueda + EQUIPO.ejesSemi[2];
        calzas.position.set(-ejeTrasero - BISAGRA_X - 0.72, 0, 0);
        dinamico(calzas, (local) => {
            [-0.95, 0.95].forEach((z) => {
                local.caja(0.5, 0.42, 0.62, 0, 0.0, z, AMARILLO, { rz: 0.5 });
                local.caja(0.52, 0.1, 0.64, 0.05, 0.05, z, 0x1d1f21, { rz: 0.5 });
            });
        });
        plataforma.add(calzas);
        grupo.add(plataforma);

        const barril = new THREE.InstancedMesh(
            recursos.geometria(new THREE.CylinderGeometry(0.27, 0.27, 1, 14).translate(0, 0.5, 0)),
            recursos.material(new THREE.MeshStandardMaterial({ color: 0x2f5d8a, roughness: 0.5, metalness: 0.3 })),
            2
        );
        const vastago = new THREE.InstancedMesh(
            recursos.geometria(new THREE.CylinderGeometry(0.12, 0.12, 1, 12).translate(0, 0.5, 0)),
            recursos.material(new THREE.MeshStandardMaterial({ color: 0xe3e6e8, roughness: 0.25, metalness: 0.7 })),
            2
        );
        [barril, vastago].forEach((malla) => {
            malla.castShadow = true;
            malla.frustumCulled = false;
            grupo.add(malla);
        });
        const LARGO_BARRIL = 4.3;
        const anclaje = new THREE.Vector3();
        const base = new THREE.Vector3();
        const direccion = new THREE.Vector3();
        const arriba = new THREE.Vector3(0, 1, 0);
        const orientacion = new THREE.Quaternion();
        const escala = new THREE.Vector3();
        const matriz = new THREE.Matrix4();
        const inicioVastago = new THREE.Vector3();

        const balizaApagada = recursos.material(new THREE.MeshBasicMaterial({ color: 0x5a3a08 }));
        const balizaPrendida = recursos.material(new THREE.MeshBasicMaterial({ color: 0xffa51c, toneMapped: false }));
        const baliza = new THREE.Mesh(recursos.geometria(new THREE.CylinderGeometry(0.22, 0.22, 0.35, 12)), balizaApagada);
        baliza.position.set(BISAGRA_X + 21, ALTO_NAVE + 0.6, -7.3);
        grupo.add(baliza);

        actualizaciones.push(({ camiones, tiempo }) => {
            const camion = camionEn(camiones, indice);
            const t = camion ? camion.t : -1;
            const inclinacion = camion ? camion.inclinacion : 0;
            plataforma.rotation.z = inclinacion;
            const fin = FASES_VOLCADORA.calzas + FASES_VOLCADORA.subida + FASES_VOLCADORA.vuelco + FASES_VOLCADORA.bajada;
            const arribaCalzas = camion ? Math.min(THREE.MathUtils.smoothstep(t, 0.1, 0.9), 1 - THREE.MathUtils.smoothstep(t, fin + 0.1, fin + 0.8)) : 0;
            calzas.position.y = -0.45 + arribaCalzas * 0.68;
            plataforma.updateMatrix();
            for (let i = 0; i < 2; i += 1) {
                const lado = i === 0 ? -1.2 : 1.2;
                base.set(BISAGRA_X + 12.7, -1.0, lado);
                anclaje.set(14.2, -0.45, lado).applyMatrix4(plataforma.matrix);
                direccion.subVectors(anclaje, base);
                const largo = direccion.length();
                direccion.divideScalar(largo);
                orientacion.setFromUnitVectors(arriba, direccion);
                escala.set(1, Math.min(LARGO_BARRIL, largo), 1);
                barril.setMatrixAt(i, matriz.compose(base, orientacion, escala));
                inicioVastago.copy(direccion).multiplyScalar(Math.min(LARGO_BARRIL, largo) - 0.3).add(base);
                escala.set(1, Math.max(0.01, largo - Math.min(LARGO_BARRIL, largo) + 0.3), 1);
                vastago.setMatrixAt(i, matriz.compose(inicioVastago, orientacion, escala));
            }
            barril.instanceMatrix.needsUpdate = true;
            vastago.instanceMatrix.needsUpdate = true;
            baliza.material = inclinacion > 0.001 && Math.sin(tiempo * 9) > 0 ? balizaPrendida : balizaApagada;
        });
    }

    // 5. Noria, galería y batería de silos; el que recibe muestra su nivel con segmentos encendidos.
    const texturaCinta = (() => {
        const { canvas, ctx } = lienzo(64, 16);
        ctx.fillStyle = "#2a2c2e";
        ctx.fillRect(0, 0, 64, 16);
        ctx.fillStyle = "#c48a2c";
        for (let x = 0; x < 64; x += 16) ctx.fillRect(x + 2, 3, 9, 10);
        return texturaDeLienzo(recursos, canvas, true);
    })();
    const materialCinta = recursos.material(new THREE.MeshStandardMaterial({ map: texturaCinta, roughness: 0.8 }));
    const loteCinta = crearLote();
    {
        const cinta = new THREE.PlaneGeometry(1, 1);
        const largoGaleria = 8 - SILOS[0] + 6;
        const uv = cinta.getAttribute("uv");
        for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * (largoGaleria / 1.2), uv.getY(i));
        loteCinta.pieza(cinta, (8 + SILOS[0] - 6) / 2, ALTO_GALERIA + 0.75, SILO_Z, 0xffffff, { rx: -Math.PI / 2, sx: largoGaleria, sy: 0.8, material: "cinta", ry: Math.PI });
        const cangilones = new THREE.PlaneGeometry(1, 1);
        const uvNoria = cangilones.getAttribute("uv");
        for (let i = 0; i < uvNoria.count; i += 1) uvNoria.setXY(i, uvNoria.getY(i) * (NORIA.alto / 1.2), uvNoria.getX(i));
        loteCinta.pieza(cangilones, NORIA.x - 0.55, NORIA.alto / 2 + 1, NORIA.z + 0.33, 0xffffff, { sx: 0.5, sy: NORIA.alto - 2, material: "cinta" });
        loteCinta.construir(escena, { ...paleta, materiales: { cinta: materialCinta } }, recursos);
    }
    lote.en(NORIA.x, 0, NORIA.z, 0, () => {
        lote.caja(2.6, 2.4, 2.4, 0, 1.2, 0, ACERO);
        [-0.55, 0.55].forEach((x) => lote.caja(0.9, NORIA.alto, 0.6, x, NORIA.alto / 2 + 1, 0, x < 0 ? 0x9aa2a6 : ACERO));
        lote.caja(2.8, 2.6, 2.2, 0, NORIA.alto + 2, 0, ACERO);
        lote.caja(3.0, 0.3, 2.4, 0.2, NORIA.alto + 3.4, 0, ACERO_OSCURO, { rz: 0.25 });
        [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].forEach(([x, z]) => lote.caja(0.18, NORIA.alto, 0.18, x, NORIA.alto / 2, z, ACERO_OSCURO));
        for (let y = 6; y < NORIA.alto; y += 6) {
            lote.caja(3.8, 0.12, 0.12, 0, y, -1.8, ACERO_OSCURO);
            lote.caja(3.8, 0.12, 0.12, 0, y, 1.8, ACERO_OSCURO);
            lote.caja(0.12, 0.12, 3.8, -1.8, y, 0, ACERO_OSCURO);
            lote.caja(0.12, 0.12, 3.8, 1.8, y, 0, ACERO_OSCURO);
            lote.barra({ x: -1.8, y: y - 6, z: 1.8 }, { x: 1.8, y, z: 1.8 }, 0.08, ACERO_OSCURO);
        }
        lote.caja(4.4, 0.15, 4.4, 0, NORIA.alto - 0.5, 0, ACERO);
        dibujarBaranda(lote, -2.2, 2.2, 2.2, 2.2, NORIA.alto - 0.4);
    });
    lote.barra({ x: NORIA.x - 0.3, y: NORIA.alto + 1.4, z: NORIA.z - 0.6 }, { x: 7, y: ALTO_GALERIA + 1.6, z: SILO_Z + 0.6 }, 0.55, ACERO);
    lote.caja(1.2, 0.12, 16, fosa.x + 1.5, 0.06, (fosa.z + NORIA.z) / 2, ACERO_OSCURO);
    const largoGaleria = 8 - SILOS[0] + 6;
    const centroGaleria = (8 + SILOS[0] - 6) / 2;
    [-1, 1].forEach((lado) => {
        const z = SILO_Z + lado * 1.1;
        lote.caja(largoGaleria, 0.22, 0.22, centroGaleria, ALTO_GALERIA, z, ACERO_OSCURO);
        lote.caja(largoGaleria, 0.18, 0.18, centroGaleria, ALTO_GALERIA + 2.2, z, ACERO_OSCURO);
        for (let x = SILOS[0] - 6; x <= 8; x += 3) {
            lote.caja(0.14, 2.2, 0.14, x, ALTO_GALERIA + 1.1, z, ACERO_OSCURO);
            lote.barra({ x, y: ALTO_GALERIA, z }, { x: x + 3, y: ALTO_GALERIA + 2.2, z }, 0.1, ACERO_OSCURO);
        }
    });
    lote.caja(largoGaleria, 0.08, 2.4, centroGaleria, ALTO_GALERIA + 0.2, SILO_Z, 0x6a7176);
    lote.caja(largoGaleria, 0.1, 2.6, centroGaleria, ALTO_GALERIA + 2.35, SILO_Z, 0xa7aeb2);
    lote.caja(largoGaleria, 0.25, 0.9, centroGaleria, ALTO_GALERIA + 0.55, SILO_Z, 0x3a3e42);
    const texturaSilo = (() => {
        const { canvas, ctx } = lienzo(256, 256);
        for (let y = 0; y < 256; y += 1) {
            const onda = 0.5 + 0.5 * Math.sin((y / 256) * Math.PI * 2 * 24);
            const gris = Math.round(196 + onda * 46);
            ctx.fillStyle = `rgb(${gris},${gris + 2},${gris + 3})`;
            ctx.fillRect(0, y, 256, 1);
        }
        ctx.fillStyle = "rgba(70,78,84,0.55)";
        for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 7, 256);
        ctx.fillStyle = "rgba(60,66,70,0.6)";
        ctx.fillRect(0, 0, 256, 3);
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        for (let x = 5; x < 256; x += 32) for (let y = 12; y < 256; y += 21) ctx.fillRect(x, y, 2, 2);
        const textura = texturaDeLienzo(recursos, canvas, true);
        textura.repeat.set(7, 3);
        return textura;
    })();
    const materialSilo = recursos.material(new THREE.MeshStandardMaterial({ map: texturaSilo, vertexColors: true, roughness: 0.42, metalness: 0.35 }));
    const loteSilos = crearLote();
    SILOS.forEach((x, numero) => {
        loteSilos.cilindro(RADIO_SILO, ALTO_SILO, x, ALTO_SILO / 2 + 0.8, SILO_Z, 0xffffff, { material: "silo", segmentos: 48, abierto: true });
        lote.cilindro(RADIO_SILO + 0.45, 0.8, x, 0.4, SILO_Z, CONCRETO, { segmentos: 40 });
        lote.pieza(new THREE.ConeGeometry(RADIO_SILO + 0.35, 5.6, 48), x, ALTO_SILO + 0.8 + 2.8, SILO_Z, 0xc4cacb, {});
        lote.cilindro(RADIO_SILO + 0.4, 0.35, x, ALTO_SILO + 0.85, SILO_Z, 0x9aa1a4, { segmentos: 48 });
        lote.cilindro(0.9, 0.7, x, ALTO_SILO + 6.6, SILO_Z, 0x9aa1a4, { segmentos: 12 });
        for (let v = 0; v < 4; v += 1) {
            const angulo = v * (Math.PI / 2) + 0.5;
            lote.caja(0.8, 0.6, 0.8, x + Math.cos(angulo) * 4.4, ALTO_SILO + 3.5, SILO_Z + Math.sin(angulo) * 4.4, 0x8d9497);
        }
        const frente = SILO_Z + RADIO_SILO + 0.35;
        const escaleraX = x + (numero === 2 ? -2.2 : 2.2);
        [-0.28, 0.28].forEach((dx) => lote.caja(0.06, ALTO_SILO, 0.06, escaleraX + dx, ALTO_SILO / 2 + 0.8, frente + 0.1, ACERO_OSCURO));
        for (let y = 1.2; y < ALTO_SILO + 0.8; y += 0.4) lote.caja(0.56, 0.04, 0.04, escaleraX, y, frente + 0.1, ACERO_OSCURO);
        for (let y = 3.5; y < ALTO_SILO + 0.8; y += 1.2) {
            lote.pieza(new THREE.TorusGeometry(0.45, 0.025, 4, 10, Math.PI), escaleraX, y, frente + 0.1, ACERO_OSCURO, { rx: Math.PI / 2 });
        }
        lote.caja(1.4, 1.0, 1.0, x - 3, 0.9, SILO_Z + RADIO_SILO + 0.4, 0x5b6166);
        lote.cilindro(0.45, 0.2, x - 3, 0.9, SILO_Z + RADIO_SILO + 0.95, 0x2a2d30, { rx: Math.PI / 2, segmentos: 12 });
        lote.caja(0.35, ALTO_GALERIA - ALTO_SILO - 5.8, 0.35, x, (ALTO_GALERIA + ALTO_SILO + 6.4) / 2, SILO_Z + 1.1, ACERO_OSCURO);
        lote.caja(0.35, ALTO_GALERIA - ALTO_SILO - 5.8, 0.35, x, (ALTO_GALERIA + ALTO_SILO + 6.4) / 2, SILO_Z - 1.1, ACERO_OSCURO);
        lote.cilindro(0.3, ALTO_GALERIA - ALTO_SILO - 6.2, x + 1.2, (ALTO_GALERIA + ALTO_SILO + 6.6) / 2, SILO_Z, ACERO, { segmentos: 8 });
    });
    loteSilos.construir(escena, { ...paleta, materiales: { silo: materialSilo } }, recursos);
    lote.en(-66, 0, -112, 0, () => {
        [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([x, z]) => lote.caja(0.2, 6, 0.2, x, 3, z, ACERO_OSCURO));
        lote.cilindro(2.6, 4.5, 0, 8.25, 0, GALVANIZADO, { segmentos: 24 });
        lote.cilindro(2.6, 2.2, 0, 4.9, 0, GALVANIZADO, { radioAbajo: 0.4, segmentos: 24 });
        lote.pieza(new THREE.ConeGeometry(2.7, 1.4, 24), 0, 11.2, 0, 0xc4cacb, {});
    });
    lote.barra({ x: SILOS[0] - 6, y: ALTO_GALERIA + 1, z: SILO_Z }, { x: -66, y: 12.5, z: -112 }, 0.4, ACERO);

    const receptor = SILOS[2];
    const segmentos = 12;
    const nivelMalla = new THREE.InstancedMesh(
        recursos.geometria(new THREE.BoxGeometry(0.7, 1.05, 0.12)),
        recursos.material(new THREE.MeshBasicMaterial({ toneMapped: false })),
        segmentos
    );
    for (let i = 0; i < segmentos; i += 1) {
        nivelMalla.setMatrixAt(i, new THREE.Matrix4().makeTranslation(receptor - 4.3, 3 + i * 1.4, SILO_Z + RADIO_SILO * 0.86 - 0.3).multiply(new THREE.Matrix4().makeRotationY(-0.53)));
        nivelMalla.setColorAt(i, new THREE.Color(0x222222));
    }
    escena.add(nivelMalla);
    lote.caja(1.1, segmentos * 1.4 + 0.4, 0.1, receptor - 4.3 + 0.03, 3 + (segmentos - 1) * 0.7, SILO_Z + RADIO_SILO * 0.86 - 0.36, 0x1c1e20, { ry: -0.53 });
    const encendido = new THREE.Color(0xffc21c);
    const lleno = new THREE.Color(0x3dff86);
    const apagadoNivel = new THREE.Color(0x2a2c2e);
    let segmentosMostrados = -1;
    let desplazamiento = 0;
    actualizaciones.push(({ nivel, dt, caudal }) => {
        const prendidos = Math.round(Math.min(1, Math.max(0, nivel)) * segmentos);
        if (prendidos !== segmentosMostrados) {
            segmentosMostrados = prendidos;
            for (let i = 0; i < segmentos; i += 1) nivelMalla.setColorAt(i, i < prendidos ? (prendidos === segmentos ? lleno : encendido) : apagadoNivel);
            if (nivelMalla.instanceColor) nivelMalla.instanceColor.needsUpdate = true;
        }
        desplazamiento = (desplazamiento + dt * caudal * 2.2) % 1;
        texturaCinta.offset.x = -desplazamiento;
    });

    // 6. Salida: ticket por la ventanilla, barrera y cartel.
    {
        const clave: ClaveEstacion = "salida";
        const indice = indiceDe(clave);
        const ventanilla = -EQUIPO.ventanilla;
        enEstacion(clave, () => {
            dibujarDelantal(lote, -18, 4, 8.4, 0);
            lote.caja(0.4, ALTO_VENTANILLA + 0.2, 0.4, ventanilla, (ALTO_VENTANILLA + 0.2) / 2, -2.05, 0x2f7a4c);
            lote.caja(0.55, 0.7, 0.45, ventanilla, ALTO_VENTANILLA, -1.95, 0x2b3034);
            lote.caja(0.2, 0.03, 0.05, ventanilla, ALTO_VENTANILLA - 0.12, -1.71, 0x0a0b0c);
            lote.caja(0.3, 0.18, 0.02, ventanilla, ALTO_VENTANILLA + 0.15, -1.72, 0x0c1216);
            lote.cilindro(0.15, 1.0, ventanilla + 0.9, 0.5, -2.05, AMARILLO, { segmentos: 10 });
            lote.caja(0.3, 1.0, 0.3, 1.5, 0.5, 2.45, AMARILLO);
        });
        const pose = poseDe(clave);
        lote.en(pose.x, 0, pose.z, -pose.rumbo, () => {
            cartel(lote, atlas, ["SALIDA"], 3.2, 1.0, 4, 2.6, -6.4, Math.PI - 0.6);
            cartel(lote, atlas, ["RETIRÁ TU TICKET"], 1.3, 0.24, ventanilla, ALTO_VENTANILLA + 0.42, -1.7, 0, "blanco", false);
        });
        const grupo = marco(clave);
        const ticket = new THREE.Mesh(recursos.geometria(new THREE.BoxGeometry(0.16, 0.005, 0.22).translate(0, 0, 0.11)), recursos.material(new THREE.MeshBasicMaterial({ color: 0xfafaf5 })));
        ticket.position.set(ventanilla, ALTO_VENTANILLA - 0.12, -1.72);
        grupo.add(ticket);
        const brazo = new THREE.Group();
        brazo.position.set(1.5, 1.08, 2.45);
        dinamico(brazo, dibujarBarrera);
        grupo.add(brazo);
        const barrera = { valor: 0, velocidad: 0 };
        const sBarrera = sParadaDe(clave) + 1.5;
        actualizaciones.push(({ camiones, dt }) => {
            const camion = camionEn(camiones, indice);
            const t = camion ? camion.t : -1;
            const salida = camion ? THREE.MathUtils.smoothstep(t, FASES_SALIDA.ticketDesde, FASES_SALIDA.ticketHasta) * (1 - THREE.MathUtils.smoothstep(t, 2.4, 2.8)) : 0;
            ticket.visible = salida > 0.01;
            ticket.scale.z = Math.max(0.01, salida);
            const abierta = (camion !== null && t >= FASES_SALIDA.barrera) || hayEquipoSobre(camiones, sBarrera);
            resorte(barrera, abierta ? 1.42 : 0, dt, 55, 6.5);
            brazo.rotation.x = barrera.valor;
        });
    }

    return {
        actualizar(entrada) {
            for (const actualizar of actualizaciones) actualizar(entrada);
        },
        bisagra(inclinacion, salida) {
            giroBisagra.makeRotationZ(inclinacion);
            traslado.makeTranslation(BISAGRA_X, 0, 0);
            salida.copy(marcoVolcadora).multiply(traslado).multiply(giroBisagra);
            traslado.makeTranslation(-BISAGRA_X, 0, 0);
            salida.multiply(traslado).multiply(marcoInverso);
        },
        hundimiento(indice) {
            return hundimientos.get(indice)?.valor ?? 0;
        },
        altura(s) {
            for (const tramo of tramosElevados) {
                if (s <= tramo.desde - RAMPA || s >= tramo.hasta + RAMPA) continue;
                if (s < tramo.desde) return ALTO_PLATAFORMA * (1 - (tramo.desde - s) / RAMPA);
                if (s > tramo.hasta) return ALTO_PLATAFORMA * (1 - (s - tramo.hasta) / RAMPA);
                return ALTO_PLATAFORMA;
            }
            return 0;
        },
        pose: poseDe,
        invalidarPantallas() {
            reiniciosVisor.forEach((reiniciar) => reiniciar());
        },
        fosa
    };
}
