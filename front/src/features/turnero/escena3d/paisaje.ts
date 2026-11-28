import * as THREE from "three";
import { coloresPara, dibujarEquipoEstacionado } from "./camion";
import { CARRIL_VUELTA } from "./disposicion";
import { BOCAS, BORDE_ASFALTO, CAMINO_CAMPO_X, CAMPO, PLAYA, tramoDeBoca } from "./guion";
import { crearLote, DIRECCION_SOL, lienzo, texturaDeLienzo } from "./recursos";
import type { Lote, Paleta, Recursos } from "./recursos";
import { ALTURA_SUELO, dibujarBoca, plano } from "./suelo";

export const COLOR_HORIZONTE = 0xe4dccb;
const COLOR_CENIT = 0x5b8fcf;
const COLOR_SILUETA = 0xa9afae;

const LARGO_RUTA = 2600;
const PLANTA = { x0: -84, x1: 142, z0: -150, z1: -12 };
const FIN_BANQUINA = 6.3;
/** Fin del pasto de la ruta: los lotes y el patio arrancan justo acá, sin pisarse. */
export const FIN_VERDE = 12;
const LINEA_BORDE = 3.45;
const CAMINO_TIERRA_X = -330;

type Rect = { x0: number; x1: number; z0: number; z1: number };
type TipoLote = "sorgo" | "soja" | "rastrojo" | "arado" | "pastura";

export function aleatorio(semilla: number): () => number {
    let estado = semilla >>> 0;
    return () => {
        estado = (estado + 0x6d2b79f5) >>> 0;
        let t = estado;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function restar(rect: Rect, hueco: Rect): Rect[] {
    if (hueco.x1 <= rect.x0 || hueco.x0 >= rect.x1 || hueco.z1 <= rect.z0 || hueco.z0 >= rect.z1) return [rect];
    const partes: Rect[] = [];
    if (hueco.x0 > rect.x0) partes.push({ ...rect, x1: hueco.x0 });
    if (hueco.x1 < rect.x1) partes.push({ ...rect, x0: hueco.x1 });
    const x0 = Math.max(rect.x0, hueco.x0);
    const x1 = Math.min(rect.x1, hueco.x1);
    if (hueco.z0 > rect.z0) partes.push({ x0, x1, z0: rect.z0, z1: hueco.z0 });
    if (hueco.z1 < rect.z1) partes.push({ x0, x1, z0: hueco.z1, z1: rect.z1 });
    return partes.filter((parte) => parte.x1 - parte.x0 > 2 && parte.z1 - parte.z0 > 2);
}

/** Surcos en un lienzo chico que se repite: de lejos el mipmap los promedia y quedan como color de lote. */
export function texturaLote(recursos: Recursos, base: string, surco: string, punto: string | null, semilla: number): THREE.CanvasTexture {
    const { canvas, ctx } = lienzo(128, 128);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 128);
    const azar = aleatorio(semilla);
    ctx.fillStyle = surco;
    for (let y = 0; y < 128; y += 4) ctx.fillRect(0, y, 128, 2);
    if (punto) {
        ctx.fillStyle = punto;
        for (let i = 0; i < 520; i += 1) ctx.fillRect(Math.floor(azar() * 128), Math.floor(azar() * 32) * 4 + 1, 2, 2);
    }
    ctx.globalAlpha = 0.07;
    for (let i = 0; i < 60; i += 1) {
        ctx.fillStyle = azar() > 0.5 ? "#000000" : "#ffffff";
        ctx.fillRect(azar() * 128, azar() * 128, 6 + azar() * 20, 2 + azar() * 6);
    }
    ctx.globalAlpha = 1;
    const textura = texturaDeLienzo(recursos, canvas, true);
    textura.anisotropy = 8;
    return textura;
}

function domoCielo(recursos: Recursos): THREE.Mesh {
    const geometria = new THREE.SphereGeometry(3600, 48, 24);
    const posiciones = geometria.getAttribute("position");
    const colores = new Float32Array(posiciones.count * 3);
    const horizonte = new THREE.Color(COLOR_HORIZONTE);
    const cenit = new THREE.Color(COLOR_CENIT);
    const brillo = new THREE.Color(0xfff0c8);
    const color = new THREE.Color();
    const direccion = new THREE.Vector3();
    for (let i = 0; i < posiciones.count; i += 1) {
        direccion.fromBufferAttribute(posiciones, i).normalize();
        const altura = Math.max(0, direccion.y);
        color.copy(horizonte).lerp(cenit, Math.pow(Math.min(1, altura / 0.55), 0.7));
        const sol = Math.max(0, direccion.dot(DIRECCION_SOL));
        color.lerp(brillo, Math.pow(sol, 6) * 0.55 * (1 - altura * 0.5));
        colores[i * 3] = color.r;
        colores[i * 3 + 1] = color.g;
        colores[i * 3 + 2] = color.b;
    }
    geometria.setAttribute("color", new THREE.BufferAttribute(colores, 3));
    const material = recursos.material(
        new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    const domo = new THREE.Mesh(recursos.geometria(geometria), material);
    domo.renderOrder = -1;
    domo.frustumCulled = false;
    return domo;
}

/** Tramos de la ruta, a lo largo de x, que no interrumpe ninguna boca del lado de la planta. */
function tramosSinBocas(): [number, number][] {
    const cortes = BOCAS.map(tramoDeBoca).sort((a, b) => a[0] - b[0]);
    const tramos: [number, number][] = [];
    let x = -LARGO_RUTA;
    for (const [desde, hasta] of cortes) {
        if (desde > x) tramos.push([x, desde]);
        x = Math.max(x, hasta);
    }
    if (x < LARGO_RUTA) tramos.push([x, LARGO_RUTA]);
    return tramos;
}

/**
 * Una capa por superficie y en orden. La banquina corre entera y la boca la tapa desde una capa más arriba:
 * cortarla dejaba ver el suelo en las cuñas entre la curva de la boca y el borde del asfalto.
 * La línea de borde sí se corta, porque la pintura va por encima de la boca.
 */
function dibujarRuta(lote: Lote): void {
    const blanco = 0xf0efe8;
    plano(lote, -LARGO_RUTA, LARGO_RUTA, -BORDE_ASFALTO, BORDE_ASFALTO, ALTURA_SUELO.asfalto, 0x4a4b4c, "asfalto");
    [1, -1].forEach((lado) => plano(lote, -LARGO_RUTA, LARGO_RUTA, lado * 0.13 - 0.06, lado * 0.13 + 0.06, ALTURA_SUELO.pintura, 0xf2c230, "pintura"));
    plano(lote, -LARGO_RUTA, LARGO_RUTA, LINEA_BORDE - 0.075, LINEA_BORDE + 0.075, ALTURA_SUELO.pintura, blanco, "pintura");
    [1, -1].forEach((lado) => {
        const [banquina0, banquina1] = lado > 0 ? [BORDE_ASFALTO, FIN_BANQUINA] : [-FIN_BANQUINA, -BORDE_ASFALTO];
        const [verde0, verde1] = lado > 0 ? [FIN_BANQUINA, FIN_VERDE] : [-FIN_VERDE, -FIN_BANQUINA];
        plano(lote, -LARGO_RUTA, LARGO_RUTA, banquina0, banquina1, ALTURA_SUELO.banquina, 0xa39577, "banquina");
        plano(lote, -LARGO_RUTA, LARGO_RUTA, verde0, verde1, ALTURA_SUELO.suelo, 0x7f8c4c, "suelo");
    });
    for (const [x0, x1] of tramosSinBocas()) plano(lote, x0, x1, -LINEA_BORDE - 0.075, -LINEA_BORDE + 0.075, ALTURA_SUELO.pintura, blanco, "pintura");
    for (const boca of BOCAS) if (boca.material !== "barro") dibujarBoca(lote, boca, ALTURA_SUELO.calle);
}

/** Eucalipto de cortina: la copa baja hasta un tercio del tronco y se afina arriba; un tronco largo con una bola arriba parece un chupetín. */
function dibujarArbol(lote: Lote): void {
    lote.cilindro(0.15, 9, 0, 4.5, 0, 0xc2b7a3, { segmentos: 3, abierto: true, radioAbajo: 0.3, horneado: true });
    lote.pieza(new THREE.IcosahedronGeometry(1, 0), -0.2, 7.4, 0.1, 0x5f7458, { sx: 2.7, sy: 4, sz: 2.5, ry: 0.4, horneado: true });
    lote.pieza(new THREE.IcosahedronGeometry(1, 0), 0.45, 11.6, -0.3, 0x6c8264, { sx: 2.1, sy: 3.6, sz: 2, ry: 1.3, rz: 0.12, horneado: true });
}

function dibujarChacra(lote: Lote, x: number, z: number, rumbo: number): void {
    lote.en(x, 0, z, rumbo, () => {
        lote.caja(14, 3.2, 8, 0, 1.6, 0, 0xece6d6, { material: "lejos", horneado: true });
        lote.caja(15, 0.4, 9.4, 0, 3.6, 2.3, 0xa4472f, { material: "lejos", horneado: true, rx: 0.5 });
        lote.caja(15, 0.4, 9.4, 0, 3.6, -2.3, 0x8f3d29, { material: "lejos", horneado: true, rx: -0.5 });
        lote.caja(22, 6, 14, 26, 3, 6, 0x9ea4a6, { material: "lejos", horneado: true });
        lote.cilindro(7.2, 22.2, 26, 6, 6, 0x868c8f, { material: "lejos", horneado: true, rx: Math.PI / 2, rz: 0, segmentos: 10 });
        lote.cilindro(5, 1.6, -18, 0.8, 14, 0x8b9194, { material: "lejos", segmentos: 18 });
        for (let pata = 0; pata < 4; pata += 1) {
            const ax = pata < 2 ? -1 : 1;
            const az = pata % 2 === 0 ? -1 : 1;
            lote.barra({ x: -10 + ax * 1.6, y: 0, z: 14 + az * 1.6 }, { x: -10 + ax * 0.25, y: 11, z: 14 + az * 0.25 }, 0.14, 0x55595c, "lejos");
        }
        lote.caja(0.6, 0.6, 1.6, -10, 11.2, 14, 0x55595c, { material: "lejos", horneado: true });
    });
}

function ruedaMolino(recursos: Recursos, paleta: Paleta, x: number, z: number, rumbo: number, escena: THREE.Scene): THREE.Group {
    const lote = crearLote();
    for (let aspa = 0; aspa < 16; aspa += 1) {
        const angulo = (aspa / 16) * Math.PI * 2;
        lote.caja(0.05, 1.5, 0.32, 0, Math.cos(angulo) * 1.1, Math.sin(angulo) * 1.1, 0xd9dcdc, { material: "lejos", horneado: true, rx: -angulo });
    }
    lote.cilindro(0.2, 0.4, 0, 0, 0, 0x55595c, { material: "lejos", rz: Math.PI / 2 });
    const rueda = new THREE.Group();
    lote.construir(rueda, paleta, recursos);
    const soporte = new THREE.Group();
    soporte.position.set(x, 11.4, z);
    soporte.rotation.y = rumbo;
    rueda.position.set(0.9, 0, 0);
    soporte.add(rueda);
    escena.add(soporte);
    return rueda;
}

function dibujarPueblo(lote: Lote): void {
    const silueta = { material: "silueta" };
    lote.en(520, 0, -2250, 0.2, () => {
        for (let i = 0; i < 26; i += 1) {
            lote.caja(18 + (i % 4) * 6, 6 + (i % 3) * 3, 14, -260 + i * 22, 3 + (i % 3) * 1.5, (i % 5) * 9, COLOR_SILUETA, silueta);
        }
        lote.cilindro(9, 7, -120, 30, 0, COLOR_SILUETA, { ...silueta, segmentos: 12 });
        lote.cilindro(1.4, 27, -120, 13.5, 0, COLOR_SILUETA, { ...silueta, segmentos: 6 });
        lote.caja(12, 16, 22, 40, 8, 10, COLOR_SILUETA, silueta);
        lote.cilindro(0, 26, 40, 29, 20, COLOR_SILUETA, { ...silueta, radioAbajo: 3.2, segmentos: 4 });
        lote.caja(6.4, 12, 6.4, 40, 22, 20, COLOR_SILUETA, silueta);
        for (let i = 0; i < 5; i += 1) lote.cilindro(7, 30, 150 + i * 15, 15, -10, COLOR_SILUETA, { ...silueta, segmentos: 10 });
        lote.caja(9, 48, 9, 222, 24, -10, COLOR_SILUETA, silueta);
        lote.cilindro(0.8, 70, 320, 35, 0, COLOR_SILUETA, { ...silueta, radioAbajo: 2.4, segmentos: 4 });
    });
}

export type Paisaje = {
    /** mojado oscurece el cielo; la cámara decide si vale la pena dibujar el sorgo en 3D. */
    actualizar: (dt: number, tiempo: number, camara: THREE.Vector3, mojado: number) => void;
};

export type DependenciasPaisaje = {
    escena: THREE.Scene;
    recursos: Recursos;
    paleta: Paleta;
    /** Lote compartido con la planta para lo que recibe sombra (ruta, banquinas). */
    lote: Lote;
};

export function crearPaisaje({ escena, recursos, paleta, lote }: DependenciasPaisaje): Paisaje {
    const domo = domoCielo(recursos);
    escena.add(domo);
    const materialDomo = domo.material as THREE.MeshBasicMaterial;
    const sol = new THREE.Mesh(
        recursos.geometria(new THREE.CircleGeometry(70, 24)),
        recursos.material(new THREE.MeshBasicMaterial({ color: 0xfff4d6, fog: false, toneMapped: false }))
    );
    sol.position.copy(DIRECCION_SOL).multiplyScalar(3400);
    sol.lookAt(0, 0, 0);
    escena.add(sol);

    const suelo = new THREE.Mesh(
        recursos.geometria(new THREE.CircleGeometry(3200, 48).rotateX(-Math.PI / 2)),
        recursos.material(new THREE.MeshBasicMaterial({ color: 0x9c8f6c }))
    );
    suelo.position.y = -0.25;
    escena.add(suelo);

    dibujarRuta(lote);

    const tipos: Record<TipoLote, THREE.MeshBasicMaterial> = {
        sorgo: recursos.material(new THREE.MeshBasicMaterial({ map: texturaLote(recursos, "#77583a", "#69502f", "#86452a", 11) })),
        soja: recursos.material(new THREE.MeshBasicMaterial({ map: texturaLote(recursos, "#6c8749", "#627d42", null, 12) })),
        rastrojo: recursos.material(new THREE.MeshBasicMaterial({ map: texturaLote(recursos, "#c6b58e", "#bcab84", "#d0c19c", 13) })),
        arado: recursos.material(new THREE.MeshBasicMaterial({ map: texturaLote(recursos, "#6d5946", "#62503e", null, 14) })),
        pastura: recursos.material(new THREE.MeshBasicMaterial({ map: texturaLote(recursos, "#879259", "#7f8a53", "#929c66", 15) }))
    };
    const paletaLejos: Paleta = {
        ...paleta,
        materiales: {
            ...paleta.materiales,
            "lote:sorgo": tipos.sorgo,
            "lote:soja": tipos.soja,
            "lote:rastrojo": tipos.rastrojo,
            "lote:arado": tipos.arado,
            "lote:pastura": tipos.pastura
        }
    };

    const azar = aleatorio(20261128);
    const lejos = crearLote();
    const huecos: Rect[] = [
        PLANTA,
        { x0: PLAYA.x0, x1: PLAYA.x1, z0: PLAYA.z0, z1: -FIN_VERDE },
        CAMPO,
        { x0: CAMINO_CAMPO_X - 3.5, x1: CAMINO_CAMPO_X + 3.5, z0: CAMPO.z1 - 1, z1: -FIN_VERDE },
        { x0: -LARGO_RUTA, x1: LARGO_RUTA, z0: -12, z1: 12 },
        { x0: CAMINO_TIERRA_X - 4, x1: CAMINO_TIERRA_X + 4, z0: -LARGO_RUTA, z1: 0 },
        { x0: -LARGO_RUTA, x1: LARGO_RUTA, z0: -566, z1: -554 }
    ];
    const lotes: (Rect & { tipo: TipoLote })[] = [];
    const ordenTipos: TipoLote[] = ["soja", "rastrojo", "arado", "pastura", "sorgo", "soja", "rastrojo"];
    for (let x = -LARGO_RUTA; x < LARGO_RUTA; ) {
        const ancho = 180 + azar() * 160;
        for (let z = -LARGO_RUTA; z < LARGO_RUTA; ) {
            const fondo = 220 + azar() * 220;
            const rect = { x0: x + 2, x1: x + ancho - 2, z0: z + 2, z1: z + fondo - 2 };
            let partes: Rect[] = [rect];
            for (const hueco of huecos) partes = partes.flatMap((parte) => restar(parte, hueco));
            const tipo = ordenTipos[Math.floor(azar() * ordenTipos.length)];
            partes.forEach((parte) => lotes.push({ ...parte, tipo }));
            z += fondo;
        }
        x += ancho;
    }
    for (const lote2 of lotes) {
        const centroX = (lote2.x0 + lote2.x1) / 2;
        const centroZ = (lote2.z0 + lote2.z1) / 2;
        if (centroX < PLANTA.x0 && centroX > -420 && centroZ < 0 && centroZ > -420) lote2.tipo = "sorgo";
        if (centroX > PLANTA.x1 && centroX < 520 && centroZ < 0 && centroZ > -420) lote2.tipo = "soja";
        const ancho = lote2.x1 - lote2.x0;
        const fondo = lote2.z1 - lote2.z0;
        const geometria = new THREE.PlaneGeometry(ancho, fondo);
        const uv = geometria.getAttribute("uv");
        const girado = azar() > 0.5;
        for (let i = 0; i < uv.count; i += 1) {
            const u = uv.getX(i) * (ancho / 26);
            const v = uv.getY(i) * (fondo / 26);
            uv.setXY(i, girado ? v : u, girado ? u : v);
        }
        lejos.pieza(geometria, centroX, 0, centroZ, 0xffffff, { rx: -Math.PI / 2, material: `lote:${lote2.tipo}` });
    }

    // Plantas de sorgo en 3D sólo en el borde cercano a la planta, donde la cámara pasa a pocos metros.
    // Una caja por tramo de surco: los costados verdes y la cara de arriba con el color óxido de las panojas.
    const surco = new THREE.BoxGeometry(2.9, 1.5, 0.45).translate(0, 0.75, 0);
    const normalesSurco = surco.getAttribute("normal");
    const coloresSurco = new Float32Array(normalesSurco.count * 3);
    const panoja = new THREE.Color(0x8a4a26);
    const hoja = new THREE.Color(0x5f6a30);
    for (let i = 0; i < normalesSurco.count; i += 1) {
        const color = normalesSurco.getY(i) > 0.5 ? panoja : hoja;
        coloresSurco.set([color.r, color.g, color.b], i * 3);
    }
    surco.setAttribute("color", new THREE.BufferAttribute(coloresSurco, 3));
    const filas: THREE.Matrix4[] = [];
    const filasAzar = aleatorio(7);
    for (let z = -16; z > -146; z -= 1.5) {
        for (let x = PLANTA.x0 - 3; x > -150; x -= 3) {
            if (Math.abs(x - CAMINO_TIERRA_X) < 6) continue;
            const escala = 0.85 + filasAzar() * 0.35;
            filas.push(new THREE.Matrix4().compose(
                new THREE.Vector3(x + filasAzar() * 0.4, 0, z),
                new THREE.Quaternion(),
                new THREE.Vector3(1, escala, 1)
            ));
        }
    }
    const sorgo = new THREE.InstancedMesh(recursos.geometria(surco), paleta.materiales.lejos, filas.length);
    const centroSorgo = new THREE.Vector3(-118, 0, -80);
    filas.forEach((matriz, indice) => sorgo.setMatrixAt(indice, matriz));
    sorgo.computeBoundingSphere();
    escena.add(sorgo);

    const arboles: THREE.Matrix4[] = [];
    const postes: THREE.Matrix4[] = [];
    const alambres: number[] = [];
    const arbolAzar = aleatorio(99);
    function hilera(x0: number, z0: number, x1: number, z1: number, cada: number): void {
        const largo = Math.hypot(x1 - x0, z1 - z0);
        for (let d = 0; d < largo; d += cada * (0.7 + arbolAzar() * 0.6)) {
            const u = d / largo;
            const escala = 0.75 + arbolAzar() * 0.55;
            arboles.push(new THREE.Matrix4().compose(
                new THREE.Vector3(x0 + (x1 - x0) * u + arbolAzar() * 2, 0, z0 + (z1 - z0) * u + arbolAzar() * 2),
                new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), arbolAzar() * 6),
                new THREE.Vector3(escala, escala * (0.85 + arbolAzar() * 0.4), escala)
            ));
        }
    }
    function alambrado(x0: number, z0: number, x1: number, z1: number): void {
        const largo = Math.hypot(x1 - x0, z1 - z0);
        for (let d = 0; d <= largo; d += 12) {
            const u = d / largo;
            postes.push(new THREE.Matrix4().makeTranslation(x0 + (x1 - x0) * u, 0.65, z0 + (z1 - z0) * u));
        }
        for (const altura of [0.6, 1.05]) alambres.push(x0, altura, z0, x1, altura, z1);
    }
    hilera(PLANTA.x0 - 10, -172, PLANTA.x1 + 40, -172, 5);
    hilera(PLANTA.x0 - 10, -165, PLANTA.x0 - 10, -40, 6);
    for (const lote2 of lotes) {
        const centroX = (lote2.x0 + lote2.x1) / 2;
        const centroZ = (lote2.z0 + lote2.z1) / 2;
        const distancia = Math.hypot(centroX, centroZ + 70);
        // Del lado de la ruta que mira la cámara general no van cortinas: taparían la planta.
        const tapaLaPlanta = centroZ > -20 && Math.abs(centroX - 60) < 900;
        // Tampoco junto a la ruta donde pasa el viaje del guion: taparían el pórtico, la playa y el camino de tierra.
        const tapaElViaje = centroZ < 0 && centroZ > -140 && centroX > 150 && centroX < 640;
        if (!tapaLaPlanta && !tapaElViaje && distancia > 260 && distancia < 2100 && arbolAzar() < 0.22) hilera(lote2.x0, lote2.z0, lote2.x1, lote2.z0, 9);
        if (!tapaLaPlanta && !tapaElViaje && distancia > 260 && distancia < 2100 && arbolAzar() < 0.08) hilera(lote2.x0, lote2.z0, lote2.x0, lote2.z1, 9);
        if (distancia < 600) {
            alambrado(lote2.x0, lote2.z1, lote2.x1, lote2.z1);
            alambrado(lote2.x0, lote2.z0, lote2.x0, lote2.z1);
        }
    }
    [[-520, -430], [760, -650]].forEach(([x, z]) => {
        hilera(x - 40, z - 30, x + 50, z - 30, 6);
        hilera(x - 40, z - 30, x - 40, z + 30, 6);
    });

    const loteArbol = crearLote();
    dibujarArbol(loteArbol);
    const geometriaArbol = loteArbol.geometria(recursos);
    const tono = new THREE.Color();
    const posicionArbol = new THREE.Vector3();
    // Un grupo por cuadrante alrededor de la planta: la cámara descarta enteros los que quedan fuera de cuadro.
    const cuadrantes: THREE.Matrix4[][] = [[], [], [], []];
    for (const matriz of arboles) {
        posicionArbol.setFromMatrixPosition(matriz);
        cuadrantes[(posicionArbol.x > 60 ? 1 : 0) + (posicionArbol.z > -70 ? 2 : 0)].push(matriz);
    }
    for (const grupo of cuadrantes) {
        if (grupo.length === 0) continue;
        const bosque = new THREE.InstancedMesh(geometriaArbol, paleta.materiales.lejos, grupo.length);
        grupo.forEach((matriz, indice) => {
            bosque.setMatrixAt(indice, matriz);
            tono.setScalar(0.85 + arbolAzar() * 0.25);
            bosque.setColorAt(indice, tono);
        });
        bosque.computeBoundingSphere();
        escena.add(bosque);
    }

    const loteAlambrado = crearLote();
    loteAlambrado.cilindro(0.07, 1.3, 0, 0, 0, 0x6b5a44, { segmentos: 3, abierto: true });
    const poste = new THREE.InstancedMesh(loteAlambrado.geometria(recursos), paleta.materiales.lejos, postes.length);
    postes.forEach((matriz, indice) => poste.setMatrixAt(indice, matriz));
    poste.computeBoundingSphere();
    escena.add(poste);

    const columnas: THREE.Matrix4[] = [];
    for (let x = -1500; x <= 1500; x += 60) {
        columnas.push(new THREE.Matrix4().makeTranslation(x, 0, 9.5));
        const caidas = [0.0, 0.45, 0.8];
        for (const [indice, lateral] of [-0.9, 0, 0.9].entries()) {
            for (let tramo = 0; tramo < 6; tramo += 1) {
                const u0 = tramo / 6;
                const u1 = (tramo + 1) / 6;
                const altura = (u: number) => 9.4 - 4 * (0.9 + caidas[indice] * 0.2) * u * (1 - u);
                alambres.push(x + u0 * 60, altura(u0), 9.5 + lateral, x + u1 * 60, altura(u1), 9.5 + lateral);
            }
        }
    }
    const lotePoste = crearLote();
    lotePoste.cilindro(0.14, 9.6, 0, 4.8, 0, 0x7a6248, { segmentos: 5 });
    lotePoste.caja(0.12, 0.12, 2.2, 0, 9.3, 0, 0x6b553e);
    [-0.9, 0, 0.9].forEach((z) => lotePoste.cilindro(0.06, 0.2, 0, 9.45, z, 0x9fb8c4, { segmentos: 4 }));
    const tendido = new THREE.InstancedMesh(lotePoste.geometria(recursos), paleta.materiales.lejos, columnas.length);
    columnas.forEach((matriz, indice) => tendido.setMatrixAt(indice, matriz));
    tendido.computeBoundingSphere();
    escena.add(tendido);
    const cables = new THREE.LineSegments(
        recursos.geometria(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(alambres, 3))),
        recursos.material(new THREE.LineBasicMaterial({ color: 0x3d3a36 }))
    );
    escena.add(cables);

    // Vía con una formación de tolvas detenida y el cruce del camino de tierra.
    lejos.caja(LARGO_RUTA * 2, 0.5, 4, 0, 0.05, -560, 0x8f877a, { material: "lejos", horneado: true });
    [-0.75, 0.75].forEach((z) => lejos.caja(LARGO_RUTA * 2, 0.14, 0.1, 0, 0.36, -560 + z, 0x4a4440, { material: "lejos", horneado: true }));
    lejos.caja(8, 0.06, 1200, CAMINO_TIERRA_X, -0.12, -600, 0xa8946c, { material: "lejos", horneado: true });
    lejos.en(CAMINO_TIERRA_X + 6, 0, -553, 0, () => {
        lejos.cilindro(0.1, 4, 0, 2, 0, 0xf2f2ee, { material: "lejos", segmentos: 4 });
        lejos.caja(0.05, 0.3, 2.4, 0, 3.6, 0, 0xf2f2ee, { material: "lejos", horneado: true, rx: 0.6 });
        lejos.caja(0.05, 0.3, 2.4, 0, 3.6, 0, 0xf2f2ee, { material: "lejos", horneado: true, rx: -0.6 });
        lejos.caja(0.06, 0.1, 2.0, 0.01, 3.6, 0, 0xc8231b, { material: "lejos", horneado: true, rx: 0.6 });
        lejos.caja(0.06, 0.1, 2.0, 0.01, 3.6, 0, 0xc8231b, { material: "lejos", horneado: true, rx: -0.6 });
    });
    const loteTolva = crearLote();
    loteTolva.caja(13, 2.2, 3.0, 0, 3.0, 0, 0x8c5a3c, { material: "lejos", horneado: true });
    loteTolva.caja(12, 0.3, 3.1, 0, 4.2, 0, 0x6f4a33, { material: "lejos", horneado: true });
    [-3.2, 0, 3.2].forEach((x) => loteTolva.cilindro(0, 1.6, x, 1.4, 0, 0x7a4e35, { material: "lejos", radioAbajo: 1.4, segmentos: 4, rx: Math.PI }));
    [-4.8, 4.8].forEach((x) => loteTolva.caja(2.4, 0.7, 2.4, x, 0.75, 0, 0x2f2c2a, { material: "lejos", horneado: true }));
    const vagones = new THREE.InstancedMesh(loteTolva.geometria(recursos, "lejos"), paleta.materiales.lejos, 18);
    for (let i = 0; i < 18; i += 1) {
        vagones.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-120 + i * 14.2, 0, -560));
        tono.setHex(i % 4 === 3 ? 0x9aa0a4 : 0xffffff);
        vagones.setColorAt(i, tono);
    }
    vagones.computeBoundingSphere();
    escena.add(vagones);
    lejos.caja(17, 3.8, 3.1, -136, 2.6, -560, 0x2f5f8f, { material: "lejos", horneado: true });
    lejos.caja(5, 1.4, 3.1, -136 + 6, 5.1, -560, 0x2f5f8f, { material: "lejos", horneado: true });

    dibujarChacra(lejos, -520, -430, 0.3);
    dibujarChacra(lejos, 760, -650, -0.4);
    const molinos = [ruedaMolino(recursos, paletaLejos, -520 + (-10 * Math.cos(0.3) + 14 * Math.sin(0.3)), -430 + (10 * Math.sin(0.3) + 14 * Math.cos(0.3)), 0.3, escena),
        ruedaMolino(recursos, paletaLejos, 760 + (-10 * Math.cos(-0.4) + 14 * Math.sin(-0.4)), -650 + (10 * Math.sin(-0.4) + 14 * Math.cos(-0.4)), -0.4, escena)];

    dibujarPueblo(lejos);
    const baliza = new THREE.Mesh(
        recursos.geometria(new THREE.SphereGeometry(2.6, 8, 6)),
        recursos.material(new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false, toneMapped: false }))
    );
    baliza.position.set(520 + Math.cos(0.2) * 320, 71, -2250 - Math.sin(0.2) * 320);
    escena.add(baliza);

    const nubes = crearLote();
    const nubeAzar = aleatorio(5);
    for (let i = 0; i < 9; i += 1) {
        const cx = -2200 + i * 520 + nubeAzar() * 200;
        const cz = -700 - nubeAzar() * 1800;
        const cy = 380 + nubeAzar() * 160;
        for (let parte = 0; parte < 9; parte += 1) {
            const radio = 40 + nubeAzar() * 50;
            nubes.esfera(radio, cx + (parte - 4) * 38 + nubeAzar() * 20, cy + nubeAzar() * 18, cz + nubeAzar() * 60, parte % 3 === 0 ? 0xf2f0ec : 0xfbfaf7, {
                material: "nube",
                sy: 0.42,
                segmentos: 9
            });
        }
    }
    const cielo = new THREE.Group();
    const materialNubes = recursos.material(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    nubes.construir(cielo, { ...paleta, materiales: { nube: materialNubes } }, recursos);
    escena.add(cielo);

    const playa = crearLote();
    lejos.construir(escena, paletaLejos, recursos);

    const trafico = [
        { colores: null, velocidad: 22, x: -500 },
        { colores: coloresPara(1), velocidad: 19, x: 300 },
        { colores: null, velocidad: 25, x: 900 }
    ].map(({ colores, velocidad, x }, indice) => {
        const grupo = new THREE.Group();
        if (colores) {
            dibujarEquipoEstacionado(playa, colores, 0, 0, 0, 0);
        } else {
            const carroceria = indice === 0 ? 0xf0efe9 : 0x9c2a22;
            playa.caja(4.6, 0.8, 1.85, 0, 0.8, 0, carroceria);
            playa.caja(indice === 0 ? 2.2 : 2.6, 0.7, 1.7, indice === 0 ? 0.6 : 0, 1.55, 0, 0x1d2a33);
            if (indice === 0) playa.caja(2.2, 0.45, 1.85, -1.2, 1.4, 0, carroceria);
            [1.5, -1.5].forEach((ex) => [0.85, -0.85].forEach((ez) => playa.cilindro(0.36, 0.25, ex, 0.36, ez, 0x18191b, { rx: Math.PI / 2 })));
        }
        playa.construir(grupo, paleta, recursos);
        grupo.position.set(x, 0, CARRIL_VUELTA);
        escena.add(grupo);
        return { grupo, velocidad };
    });

    return {
        actualizar(dt, tiempo, camara, mojado) {
            // De lejos los surcos 3D no se distinguen de la textura del lote y son el grupo más pesado del paisaje.
            sorgo.visible = camara.distanceTo(centroSorgo) < 400;
            materialDomo.color.setScalar(1 - 0.42 * mojado);
            materialNubes.color.setScalar(1 - 0.4 * mojado);
            for (const molino of molinos) molino.rotation.x += dt * 1.6;
            cielo.position.x += dt * 1.2;
            baliza.visible = tiempo % 1.4 < 0.5;
            for (const vehiculo of trafico) {
                vehiculo.grupo.position.x += vehiculo.velocidad * dt;
                if (vehiculo.grupo.position.x > 1300) vehiculo.grupo.position.x = -1300;
            }
        }
    };
}
