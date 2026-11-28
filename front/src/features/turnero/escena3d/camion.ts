import * as THREE from "three";
import type { Grano } from "../engine/types";
import { EQUIPO } from "./disposicion";
import { crearLote } from "./recursos";
import type { Lote, Paleta, Recursos } from "./recursos";
import type { PoseEquipo } from "./recorrido";

export type ColoresEquipo = { cabina: number; semi: number; lona: number };

const COLORES_CABINA = [0xc7362b, 0xe8e6df, 0x2a5aa0, 0xe0a21e, 0x2f7a4c, 0xd9622b];
const COLORES_SEMI = [0xd8d2c0, 0x9aa5ad, 0xc2412f, 0x2f5c8a, 0xe2dccd];
const COLORES_LONA = [0x2f4a3a, 0x37516e, 0x6b5a3a];

export const COLOR_GRANO: Record<Grano, number> = {
    Sorgo: 0xa85a2c,
    Soja: 0xd3b67c,
    Maiz: 0xe2ac2a,
    Trigo: 0xcf9c48
};

export function coloresPara(semilla: number): ColoresEquipo {
    return {
        cabina: COLORES_CABINA[semilla % COLORES_CABINA.length],
        semi: COLORES_SEMI[(semilla * 7 + 3) % COLORES_SEMI.length],
        lona: COLORES_LONA[(semilla * 5 + 1) % COLORES_LONA.length]
    };
}

function sombra(color: number, factor: number): number {
    const r = Math.round(((color >> 16) & 255) * factor);
    const g = Math.round(((color >> 8) & 255) * factor);
    const b = Math.round((color & 255) * factor);
    return (r << 16) | (g << 8) | b;
}

const OSCURO = 0x24262a;
const METAL = 0xb9bec4;
const VIDRIO = 0x16222c;
const COLA = -EQUIPO.colaSemi;
const MEDIO_SEMI = (EQUIPO.frenteSemi + COLA) / 2;
const LARGO_SEMI = EQUIPO.frenteSemi - COLA;

/** Tractor con cabina adelantada; origen en el eje motriz a ras del piso, +X hacia adelante, -Z del lado del chofer. */
export function dibujarTractor(lote: Lote, colores: ColoresEquipo, luces: boolean): void {
    const cabina = colores.cabina;
    lote.caja(5.9, 0.3, 0.9, 1.85, 0.85, 0, OSCURO);
    lote.caja(2.25, 2.4, 2.5, 3.83, 2.35, 0, cabina);
    lote.caja(0.04, 2.3, 2.4, 2.69, 2.35, 0, sombra(cabina, 0.75));
    const perfil = new THREE.Shape([
        new THREE.Vector2(2.72, 3.55),
        new THREE.Vector2(4.75, 3.55),
        new THREE.Vector2(3.75, 4.2),
        new THREE.Vector2(2.72, 4.2)
    ]);
    lote.pieza(new THREE.ExtrudeGeometry(perfil, { depth: 2.3, bevelEnabled: false }).translate(0, 0, -1.15), 0, 0, 0, cabina);
    lote.caja(0.3, 0.08, 2.45, 4.98, 3.5, 0, OSCURO);
    lote.caja(0.05, 1.0, 2.2, 4.96, 2.85, 0, VIDRIO);
    lote.caja(0.07, 0.08, 2.3, 4.97, 2.32, 0, OSCURO);
    [1, -1].forEach((lado) => {
        lote.caja(1.05, 0.85, 0.05, 4.2, 2.85, lado * 1.255, VIDRIO);
        lote.caja(0.04, 1.9, 0.02, 3.6, 2.1, lado * 1.26, sombra(cabina, 0.7));
        lote.caja(2.2, 0.12, 0.03, 3.83, 1.55, lado * 1.262, 0xf2f0ea);
        lote.caja(0.5, 0.08, 0.32, 4.1, 0.75, lado * 1.12, OSCURO);
        lote.caja(0.5, 0.08, 0.3, 4.1, 1.08, lado * 1.18, OSCURO);
        lote.caja(0.3, 0.05, 0.05, 4.85, 3.0, lado * 1.38, OSCURO);
        lote.caja(0.08, 0.55, 0.22, 4.95, 2.85, lado * 1.52, OSCURO);
        lote.caja(1.25, 0.06, 0.75, 0, 1.12, lado * 0.9, OSCURO);
        lote.caja(1.1, 0.35, 0.36, 3.6, 1.1, lado * 1.1, sombra(cabina, 0.8));
    });
    lote.caja(0.06, 0.95, 1.9, 4.97, 1.65, 0, 0x1b1c1e);
    for (let i = 0; i < 4; i += 1) lote.caja(0.03, 0.05, 1.8, 5.0, 1.32 + i * 0.2, 0, METAL);
    lote.caja(0.25, 0.4, 2.5, 5.02, 0.95, 0, 0x3a3d40);
    lote.cilindro(0.33, 1.4, 1.6, 0.85, -1.0, METAL, { rz: Math.PI / 2, segmentos: 14 });
    lote.caja(0.8, 0.5, 0.45, 1.6, 0.85, 1.0, OSCURO);
    lote.cilindro(0.09, 2.6, 2.52, 2.45, 0.98, METAL, { segmentos: 8 });
    lote.cilindro(0.16, 1.7, 2.5, 2.25, -0.98, OSCURO, { segmentos: 8 });
    lote.cilindro(0.65, 0.12, EQUIPO.quintaRueda, 1.06, 0, 0x1b1c1e, { segmentos: 20 });
    if (!luces) return;
    [1, -1].forEach((lado) => {
        lote.caja(0.05, 0.18, 0.42, 5.15, 1.02, lado * 0.82, 0xfff4d0, { material: "luz" });
    });
}

/** Semirremolque cerealero; origen en el perno rey a ras del piso. La compuerta y la carga van aparte porque se mueven. */
export function dibujarSemi(lote: Lote, colores: ColoresEquipo, luces: boolean): void {
    const caja = colores.semi;
    const costilla = sombra(caja, 0.78);
    const piso = EQUIPO.pisoSemi;
    const altoLateral = 1.9;
    const medioLateral = piso + 0.15 + altoLateral / 2;
    const arriba = piso + 0.15 + altoLateral;
    lote.caja(LARGO_SEMI - 0.3, 0.35, 0.25, MEDIO_SEMI, piso - 0.23, 0.5, OSCURO);
    lote.caja(LARGO_SEMI - 0.3, 0.35, 0.25, MEDIO_SEMI, piso - 0.23, -0.5, OSCURO);
    lote.caja(LARGO_SEMI, 0.15, 2.6, MEDIO_SEMI, piso + 0.07, 0, sombra(caja, 0.6));
    lote.caja(0.06, altoLateral, 2.6, EQUIPO.frenteSemi - 0.03, medioLateral, 0, caja);
    [1, -1].forEach((lado) => {
        lote.caja(LARGO_SEMI, altoLateral, 0.06, MEDIO_SEMI, medioLateral, lado * 1.27, caja);
        for (let x = COLA + 0.25; x < EQUIPO.frenteSemi - 0.1; x += 1.04) {
            lote.caja(0.1, altoLateral, 0.06, x, medioLateral, lado * 1.32, costilla);
        }
        lote.caja(LARGO_SEMI, 0.08, 0.06, MEDIO_SEMI, piso + 0.75, lado * 1.33, costilla);
        lote.caja(LARGO_SEMI, 0.08, 0.06, MEDIO_SEMI, piso + 1.45, lado * 1.33, costilla);
        lote.caja(LARGO_SEMI + 0.1, 0.1, 0.12, MEDIO_SEMI, arriba, lado * 1.3, 0x3a3d40);
        lote.caja(0.12, altoLateral + 0.1, 0.12, COLA, medioLateral, lado * 1.27, 0x3a3d40);
        if (luces) {
            let blanco = false;
            for (let x = COLA + 0.3; x < EQUIPO.frenteSemi - 0.3; x += 0.5) {
                lote.caja(0.5, 0.1, 0.02, x, piso + 0.27, lado * 1.305, blanco ? 0xf4f4ef : 0xc8231b);
                blanco = !blanco;
            }
        } else {
            lote.caja(LARGO_SEMI - 0.6, 0.1, 0.02, MEDIO_SEMI, piso + 0.27, lado * 1.305, 0xd8d4cc);
        }
        lote.caja(3.8, 0.06, 0.62, -EQUIPO.distanciaEjeSemi, 1.2, lado * 1.0, OSCURO);
        lote.caja(0.03, 0.55, 0.62, COLA + 0.45, 0.5, lado * 0.95, 0x111111);
        lote.caja(0.12, 1.0, 0.12, -1.2, 0.65, lado * 0.62, OSCURO);
        lote.caja(0.3, 0.06, 0.3, -1.2, 0.15, lado * 0.62, OSCURO);
    });
    if (luces) for (let x = COLA + 0.8; x < EQUIPO.frenteSemi; x += 1.5) lote.caja(0.06, 0.06, 2.6, x, arriba + 0.06, 0, 0x5a5e62);
    lote.cilindro(0.2, LARGO_SEMI - 0.2, MEDIO_SEMI, arriba + 0.12, 1.1, colores.lona, { rz: Math.PI / 2, segmentos: 10 });
    lote.caja(0.12, 0.15, 2.3, COLA + 0.05, 0.62, 0, OSCURO);
    lote.caja(0.08, 0.5, 0.08, COLA + 0.1, 0.88, 0.8, OSCURO);
    lote.caja(0.08, 0.5, 0.08, COLA + 0.1, 0.88, -0.8, OSCURO);
    lote.caja(0.08, 0.2, 2.4, COLA - 0.02, piso - 0.2, 0, 0x3a3d40);
    lote.caja(0.03, 0.2, 0.5, COLA - 0.05, piso - 0.22, 0, 0xf4f4ef);
    lote.caja(0.032, 0.05, 0.5, COLA - 0.05, piso - 0.14, 0, 0x1f4f9a);
    lote.caja(0.05, 0.14, 0.3, COLA - 0.05, piso - 0.2, 0.92, 0x5a0d0a, { material: luces ? "freno" : "mate" });
    lote.caja(0.05, 0.14, 0.3, COLA - 0.05, piso - 0.2, -0.92, 0x5a0d0a, { material: luces ? "freno" : "mate" });
}

export function dibujarCompuerta(lote: Lote, colores: ColoresEquipo): void {
    lote.caja(0.08, 1.9, 2.5, 0, -0.95, 0, colores.semi);
    for (let z = -1; z <= 1; z += 0.5) lote.caja(0.04, 1.9, 0.06, -0.06, -0.95, z, sombra(colores.semi, 0.78));
    lote.caja(0.05, 0.08, 2.5, -0.06, -1.82, 0, 0x3a3d40);
}

/** El rayo de color desparejo hace que el giro se note. */
export function dibujarRueda(lote: Lote, x: number, y: number, z: number, rotacion = 0, simple = false): void {
    lote.cilindro(EQUIPO.radioRueda, 0.3, x, y, z, 0x18191b, { rx: Math.PI / 2, segmentos: simple ? 10 : 16 });
    lote.pieza(new THREE.CylinderGeometry(0.3, 0.3, 0.32, simple ? 6 : 12), x, y, z, 0xa8adb2, { rx: Math.PI / 2 });
    if (simple) return;
    lote.caja(0.5, 0.07, 0.34, x, y, z, 0x6a6f74, { rz: rotacion });
    lote.caja(0.1, 0.1, 0.35, x + Math.cos(rotacion + 1) * 0.2, y + Math.sin(rotacion + 1) * 0.2, z, 0xd94a1f);
}

type Rueda = { parte: "tractor" | "semi"; x: number; z: number; dirige: boolean };

const ADELANTE = EQUIPO.ejeTractor - EQUIPO.ejeDelantero;

export const RUEDAS: readonly Rueda[] = [
    { parte: "tractor", x: ADELANTE, z: 1.02, dirige: true },
    { parte: "tractor", x: ADELANTE, z: -1.02, dirige: true },
    ...[0.72, 1.06, -0.72, -1.06].map((z) => ({ parte: "tractor" as const, x: 0, z, dirige: false })),
    ...EQUIPO.ejesSemi.flatMap((x) =>
        [0.78, 1.12, -0.78, -1.12].map((z) => ({ parte: "semi" as const, x: -x, z, dirige: false }))
    )
];

export function dibujarTractorEstacionado(lote: Lote, colores: ColoresEquipo): void {
    dibujarTractor(lote, colores, false);
    RUEDAS.filter((rueda) => rueda.parte === "tractor").forEach((rueda, indice) => dibujarRueda(lote, rueda.x, EQUIPO.radioRueda, rueda.z, indice, true));
}

export function dibujarSemiEstacionado(lote: Lote, colores: ColoresEquipo, quiebre: number): void {
    lote.en(EQUIPO.quintaRueda, 0, 0, quiebre, () => {
        dibujarSemi(lote, colores, false);
        lote.en(COLA - 0.04, EQUIPO.pisoSemi + 2.05, 0, 0, () => dibujarCompuerta(lote, colores));
        RUEDAS.filter((rueda) => rueda.parte === "semi").forEach((rueda, indice) =>
            dibujarRueda(lote, rueda.x, EQUIPO.radioRueda, rueda.z, indice * 1.7, true)
        );
    });
}

/** Equipo quieto: va al lote estático, sin costo propio de dibujo. Origen en el eje motriz. */
export function dibujarEquipoEstacionado(lote: Lote, colores: ColoresEquipo, x: number, z: number, rumbo: number, quiebre: number): void {
    lote.en(x, 0, z, -rumbo, () => {
        dibujarTractorEstacionado(lote, colores);
        dibujarSemiEstacionado(lote, colores, quiebre);
    });
}

export type Equipo = {
    id: number;
    colores: string;
    raiz: THREE.Group;
    tractor: THREE.Group;
    cuerpo: THREE.Group;
    semi: THREE.Group;
    carga: THREE.Mesh;
    compuerta: THREE.Group;
    frenos: THREE.Mesh;
    giros: THREE.Mesh[];
    giroRuedas: number;
    cabeceo: number;
    viraje: number;
};

export type EstadoEquipo = {
    pose: PoseEquipo;
    alturaTractor: number;
    cabeceoTractor: number;
    alturaSemi: number;
    cabeceoSemi: number;
    bisagra: THREE.Matrix4 | null;
    avance: number;
    aceleracion: number;
    detenido: boolean;
    curvaDelante: number;
    curvaRuedas: number;
    tiempo: number;
    carga: number;
    compuerta: number;
    dt: number;
    /** Rolido sobre el eje largo: el barro mece apenas al equipo. */
    balanceo: number;
};

export type Flota = {
    agregar: (id: number, colores: ColoresEquipo, grano: Grano) => Equipo;
    quitar: (equipo: Equipo) => void;
    ubicar: (equipo: Equipo, estado: EstadoEquipo) => void;
    /** Escribe las ruedas de todos los equipos en el InstancedMesh compartido; va una vez por cuadro, después de ubicar. */
    cerrarCuadro: (equipos: readonly Equipo[]) => void;
    liberar: () => void;
};

type GeometriasEquipo = {
    tractor: THREE.BufferGeometry;
    luces: THREE.BufferGeometry;
    semi: THREE.BufferGeometry;
    freno: THREE.BufferGeometry;
    compuerta: THREE.BufferGeometry;
    usos: number;
};

/** Un InstancedMesh para todas las ruedas de todos los camiones; geometrías compartidas por combinación de colores. */
export function crearFlota(escena: THREE.Scene, recursos: Recursos, paleta: Paleta, capacidad: number): Flota {
    const mate = paleta.materiales.mate;
    const porColores = new Map<string, GeometriasEquipo>();
    const materialesCarga = new Map<Grano, THREE.MeshStandardMaterial>();
    const frenoApagado = recursos.material(new THREE.MeshBasicMaterial({ color: 0x4a0b08 }));
    const frenoEncendido = recursos.material(new THREE.MeshBasicMaterial({ color: 0xff2a14, toneMapped: false }));
    const ambar = recursos.material(new THREE.MeshBasicMaterial({ color: 0xffa01c, toneMapped: false }));
    const geometriaCarga = recursos.geometria(new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0));
    const geometriaGiro = recursos.geometria(new THREE.BoxGeometry(0.06, 0.12, 0.2));

    const loteRueda = crearLote();
    dibujarRueda(loteRueda, 0, 0, 0);
    const ruedas = new THREE.InstancedMesh(loteRueda.geometria(recursos), mate, capacidad * RUEDAS.length);
    ruedas.count = 0;
    ruedas.castShadow = true;
    ruedas.receiveShadow = true;
    // Las ruedas recorren toda la planta: la esfera de recorte de la primera instancia no las contiene.
    ruedas.frustumCulled = false;
    escena.add(ruedas);

    function claveDe(colores: ColoresEquipo): string {
        return `${colores.cabina}|${colores.semi}|${colores.lona}`;
    }

    function liberarGeometrias(geometrias: GeometriasEquipo): void {
        [geometrias.tractor, geometrias.luces, geometrias.semi, geometrias.freno, geometrias.compuerta].forEach((geometria) => geometria.dispose());
    }

    // Por combinación de colores y con conteo de usos: el monitor recibe turnos sin fin y no puede acumular geometrías.
    function geometrias(colores: ColoresEquipo): GeometriasEquipo {
        const clave = claveDe(colores);
        const existentes = porColores.get(clave);
        if (existentes) {
            existentes.usos += 1;
            return existentes;
        }
        const loteTractor = crearLote();
        dibujarTractor(loteTractor, colores, true);
        const loteSemi = crearLote();
        dibujarSemi(loteSemi, colores, true);
        const loteCompuerta = crearLote();
        dibujarCompuerta(loteCompuerta, colores);
        const nuevas = {
            tractor: loteTractor.geometria(),
            luces: loteTractor.geometria(undefined, "luz"),
            semi: loteSemi.geometria(),
            freno: loteSemi.geometria(undefined, "freno"),
            compuerta: loteCompuerta.geometria(),
            usos: 1
        };
        porColores.set(clave, nuevas);
        return nuevas;
    }

    function materialCarga(grano: Grano): THREE.MeshStandardMaterial {
        const existente = materialesCarga.get(grano);
        if (existente) return existente;
        const material = recursos.material(new THREE.MeshStandardMaterial({ color: COLOR_GRANO[grano], roughness: 1 }));
        materialesCarga.set(grano, material);
        return material;
    }

    function malla(geometria: THREE.BufferGeometry, material: THREE.Material, padre: THREE.Object3D, sombra = true): THREE.Mesh {
        const resultado = new THREE.Mesh(geometria, material);
        resultado.castShadow = sombra;
        resultado.receiveShadow = sombra;
        padre.add(resultado);
        return resultado;
    }

    const ajuste = new THREE.Matrix4();
    const rueda = new THREE.Matrix4();
    const giro = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const posicion = new THREE.Vector3();
    const unidad = new THREE.Vector3(1, 1, 1);

    return {
        agregar(id, colores, grano) {
            const geo = geometrias(colores);
            const raiz = new THREE.Group();
            raiz.matrixAutoUpdate = false;
            const tractor = new THREE.Group();
            tractor.rotation.order = "YZX";
            const cuerpo = new THREE.Group();
            tractor.add(cuerpo);
            malla(geo.tractor, mate, cuerpo);
            malla(geo.luces, paleta.materiales.luz, cuerpo, false);
            const semi = new THREE.Group();
            semi.rotation.order = "YZX";
            malla(geo.semi, mate, semi);
            const frenos = malla(geo.freno, frenoApagado, semi, false);
            const carga = malla(geometriaCarga, materialCarga(grano), semi);
            carga.position.set(COLA + 0.08, EQUIPO.pisoSemi + 0.15, 0);
            carga.scale.set(LARGO_SEMI - 0.18, 1.75, 2.48);
            const compuerta = new THREE.Group();
            compuerta.position.set(COLA - 0.04, EQUIPO.pisoSemi + 2.05, 0);
            malla(geo.compuerta, mate, compuerta);
            semi.add(compuerta);
            const giros = [
                [cuerpo, 5.14, 1.05, 1.18],
                [semi, COLA - 0.06, EQUIPO.pisoSemi - 0.2, 1.22],
                [cuerpo, 5.14, 1.05, -1.18],
                [semi, COLA - 0.06, EQUIPO.pisoSemi - 0.2, -1.22]
            ].map(([padre, x, y, z]) => {
                const luz = malla(geometriaGiro, ambar, padre as THREE.Object3D, false);
                luz.position.set(x as number, y as number, z as number);
                luz.visible = false;
                return luz;
            });
            raiz.add(tractor, semi);
            escena.add(raiz);
            return { id, colores: claveDe(colores), raiz, tractor, cuerpo, semi, carga, compuerta, frenos, giros, giroRuedas: 0, cabeceo: 0, viraje: 0 };
        },
        quitar(equipo) {
            escena.remove(equipo.raiz);
            const usadas = porColores.get(equipo.colores);
            if (!usadas) return;
            usadas.usos -= 1;
            if (usadas.usos > 0) return;
            liberarGeometrias(usadas);
            porColores.delete(equipo.colores);
        },
        liberar() {
            porColores.forEach(liberarGeometrias);
            porColores.clear();
        },
        ubicar(equipo, estado) {
            const { tractor, semi } = estado.pose;
            if (estado.bisagra) equipo.raiz.matrix.copy(estado.bisagra);
            else equipo.raiz.matrix.identity();
            equipo.raiz.matrixWorldNeedsUpdate = true;
            equipo.tractor.position.set(tractor.x, estado.alturaTractor, tractor.z);
            equipo.tractor.rotation.set(estado.balanceo, -tractor.rumbo, estado.cabeceoTractor);
            equipo.semi.position.set(semi.x, estado.alturaSemi, semi.z);
            equipo.semi.rotation.set(estado.balanceo * 0.7, -semi.rumbo, estado.cabeceoSemi);
            const objetivoCabeceo = Math.max(-0.018, Math.min(0.012, estado.aceleracion * 0.009));
            equipo.cabeceo += (objetivoCabeceo - equipo.cabeceo) * Math.min(1, estado.dt * 6);
            equipo.cuerpo.rotation.z = equipo.cabeceo;
            equipo.giroRuedas -= estado.avance / EQUIPO.radioRueda;
            equipo.viraje = -Math.atan(ADELANTE * estado.curvaRuedas);
            equipo.frenos.material = estado.aceleracion < -0.2 || estado.detenido ? frenoEncendido : frenoApagado;
            const prendido = Math.sin(estado.tiempo * Math.PI * 3) > 0;
            const lado = Math.abs(estado.curvaDelante) > 1e-4 ? Math.sign(estado.curvaDelante) : 0;
            for (let i = 0; i < 4; i += 1) {
                const derecha = i < 2;
                equipo.giros[i].visible = prendido && lado !== 0 && derecha === lado > 0;
            }
            const vacio = estado.carga <= 0.001;
            equipo.carga.visible = !vacio;
            if (!vacio) {
                const raiz = Math.sqrt(estado.carga);
                equipo.carga.scale.x = (LARGO_SEMI - 0.18) * Math.min(1, raiz * 1.08);
                equipo.carga.scale.y = 0.05 + 1.7 * raiz;
            }
            equipo.compuerta.rotation.z = -estado.compuerta;
        },
        cerrarCuadro(equipos) {
            let indice = 0;
            for (const equipo of equipos) {
                equipo.raiz.updateMatrixWorld(true);
                for (const definicion of RUEDAS) {
                    const padre = definicion.parte === "tractor" ? equipo.tractor : equipo.semi;
                    euler.set(0, definicion.dirige ? equipo.viraje : 0, equipo.giroRuedas);
                    giro.setFromEuler(euler);
                    posicion.set(definicion.x, EQUIPO.radioRueda, definicion.z);
                    rueda.compose(posicion, giro, unidad);
                    ajuste.multiplyMatrices(padre.matrixWorld, rueda);
                    ruedas.setMatrixAt(indice, ajuste);
                    indice += 1;
                }
            }
            ruedas.count = indice;
            ruedas.instanceMatrix.needsUpdate = true;
        }
    };
}
